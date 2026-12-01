// Importa piezas en bloque a Supabase desde una carpeta con un CSV y sus fotos.
// Procedimiento completo: .claude/skills/importar-piezas/SKILL.md
//
// Uso:
//   node scripts/import-products.mjs <carpeta> --dry-run   # comprueba todo sin tocar nada (no pide contraseña)
//   node scripts/import-products.mjs <carpeta>             # importa las piezas OCULTAS
//   node scripts/import-products.mjs <carpeta> --publicar  # importa las piezas ya visibles en la web
//
// Hace lo mismo que el panel (/panel): comprime cada foto a webp, la sube al bucket product-images
// y guarda la pieza con admin_save_product() en una sola operación. Entra con un usuario
// administrador (correo y contraseña), nunca con la clave service_role: mandan las políticas RLS.
// Nunca sobrescribe: si una pieza ya existe, se salta.

import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';
import sharp from 'sharp';
import { createClient } from '@supabase/supabase-js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// --- Reglas compartidas con el panel: si cambian allí, cambiarlas aquí ---
// Categorías y prefijo del id (src/lib/panel.ts → ID_PREFIX)
const CATEGORIES = {
  bolso: { name: 'Bolso', prefix: 'bolso' },
  neceser: { name: 'Neceser', prefix: 'neceser' },
  correa: { name: 'Correa', prefix: 'correa' },
  accesorio: { name: 'Accesorio', prefix: 'accesorio' },
};
const MAX_IMAGES = 10; // src/app/panel/actions.ts
const MAX_NAME = 80;
const BUCKET = 'product-images'; // src/lib/images.ts
// Fotos: mismo tamaño que el panel (1600 px de lado largo) y objetivo de peso de CLAUDE.md
const MAX_SIDE = 1600;
const TARGET_BYTES = 300 * 1024;
const QUALITIES = [82, 74, 66, 58];
const PHOTO_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);

// "Tote Otoño" en Bolso → "bolso-tote-otono" (igual que baseProductId en src/lib/panel.ts)
function baseProductId(prefix, name) {
  const slug = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50)
    .replace(/-+$/g, '');
  return `${prefix}-${slug || 'pieza'}`;
}

// --- Utilidades ---
const normalizeKey = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase();

const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;

function parseYesNo(value, fallback) {
  const v = normalizeKey(value);
  if (v === '') return fallback;
  if (['si', 's', 'yes', 'y', 'true', '1', 'x'].includes(v)) return true;
  if (['no', 'n', 'false', '0'].includes(v)) return false;
  return null; // no válido
}

function parsePrice(value) {
  const v = String(value ?? '').replace(/€/g, '').trim();
  if (v === '') return { ok: true, price: null };
  const n = Number(v.replace(/\s/g, '').replace(',', '.'));
  if (!Number.isFinite(n) || n < 0 || n > 99999) return { ok: false };
  return { ok: true, price: Math.round(n * 100) / 100 };
}

// CSV sencillo: comillas, saltos de línea dentro de comillas y separador ; o , (Excel en español usa ;)
function parseCsv(text) {
  text = text.replace(/^﻿/, '');
  const firstLine = text.split(/\r?\n/)[0];
  const delim = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ',';
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === delim) {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v.trim() !== ''));
}

// Columnas aceptadas (sin tildes ni mayúsculas) → campo
const COLUMNS = {
  nombre: 'name',
  categoria: 'category',
  descripcion: 'description',
  grupo: 'collection',
  precio: 'price',
  fotos: 'photos',
  disponible: 'inStock',
  novedades: 'isFeatured',
};

async function loadRows(folder) {
  const csvPath = join(folder, 'piezas.csv');
  if (!existsSync(csvPath)) throw new Error(`No encuentro ${csvPath}. Usa la plantilla de la skill importar-piezas.`);
  const [header, ...body] = parseCsv(await readFile(csvPath, 'utf8'));
  if (!header) throw new Error('piezas.csv está vacío.');
  const keys = header.map((h) => COLUMNS[normalizeKey(h)] ?? null);
  const unknown = header.filter((h, i) => !keys[i] && h.trim());
  if (unknown.length) throw new Error(`Columnas desconocidas en piezas.csv: ${unknown.join(', ')}`);
  for (const required of ['name', 'category', 'photos']) {
    if (!keys.includes(required)) {
      const label = Object.keys(COLUMNS).find((k) => COLUMNS[k] === required);
      throw new Error(`Falta la columna obligatoria «${label}» en piezas.csv.`);
    }
  }
  return body.map((cells, i) => {
    const raw = {};
    keys.forEach((key, j) => key && (raw[key] = (cells[j] ?? '').trim()));
    return { line: i + 2, raw }; // línea del CSV (la 1 es la cabecera)
  });
}

// Comprime una foto como el panel: orientación EXIF, 1600 px de lado largo, webp.
// Baja la calidad por pasos hasta quedar en ≤ 300 KB.
async function compressPhoto(path) {
  let out;
  for (const quality of QUALITIES) {
    out = await sharp(path)
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
      .webp({ quality })
      .toBuffer();
    if (out.length <= TARGET_BYTES) break;
  }
  return out;
}

// Contraseña sin que se vea en pantalla
async function askHidden(question) {
  const stdin = process.stdin;
  if (!stdin.isTTY) {
    throw new Error(
      'No puedo pedir la contraseña en esta terminal. Ejecuta el script en PowerShell o Terminal, ' +
        'o define IMPORT_EMAIL e IMPORT_PASSWORD solo para esta sesión de la terminal.'
    );
  }
  process.stdout.write(question);
  return new Promise((resolvePassword) => {
    let value = '';
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n' || ch === '\u0004') {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off('data', onData);
          process.stdout.write('\n');
          resolvePassword(value);
          return;
        }
        if (ch === '\u0003') process.exit(130);
        if (ch === '\u007f' || ch === '\b') value = value.slice(0, -1);
        else value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const publish = args.includes('--publicar');
  const folderArg = args.find((a) => !a.startsWith('--'));
  if (!folderArg) {
    console.log('Uso: node scripts/import-products.mjs <carpeta> [--dry-run] [--publicar]');
    process.exit(1);
  }
  const folder = resolve(folderArg);

  const envFile = join(root, '.env.local');
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('Faltan NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en .env.local.');
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  console.log(`${dryRun ? 'PRUEBA (no se cambia nada)' : 'IMPORTACIÓN'} · ${folder}`);

  // Grupos (colecciones): lectura pública
  const { data: collections, error: colError } = await supabase.from('collections').select('name, category');
  if (colError) throw new Error(`No se han podido leer los grupos: ${colError.message}`);

  // Sesión de administrador (solo al importar de verdad)
  if (!dryRun) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const email = process.env.IMPORT_EMAIL || (await rl.question('Correo de administrador: ')).trim();
    rl.close();
    const password = process.env.IMPORT_PASSWORD || (await askHidden('Contraseña: '));
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) throw new Error(`No se ha podido entrar: ${authError.message}`);
    const { data: isAdmin } = await supabase.rpc('is_admin');
    if (!isAdmin) throw new Error('Esa cuenta no es administradora (no está en la tabla admins).');
  }

  // Ids que ya existen. Con sesión se ven también las piezas ocultas; en la prueba, solo las visibles.
  const { data: existing, error: idsError } = dryRun
    ? await supabase.from('catalog').select('id')
    : await supabase.from('products').select('id');
  if (idsError) throw new Error(`No se han podido leer las piezas existentes: ${idsError.message}`);
  const existingIds = new Set((existing ?? []).map((r) => r.id));

  // Fotos de la carpeta (búsqueda sin distinguir mayúsculas)
  const files = new Map((await readdir(folder)).map((f) => [f.toLowerCase(), f]));

  // --- 1. Comprobar TODAS las filas antes de subir nada ---
  const rows = await loadRows(folder);
  if (rows.length === 0) throw new Error('piezas.csv no tiene ninguna pieza.');

  const pieces = [];
  const errors = [];
  const seenIds = new Set();

  for (const { line, raw } of rows) {
    const problems = [];
    const name = raw.name ?? '';
    if (!name) problems.push('falta el nombre');
    if (name.length > MAX_NAME) problems.push(`nombre de más de ${MAX_NAME} letras`);

    const cat = CATEGORIES[normalizeKey(raw.category).replace(/(es|s)$/, '')];
    if (!cat) problems.push(`categoría «${raw.category}» no válida (Bolso, Neceser, Correa o Accesorio)`);

    let collection = null;
    if (raw.collection && cat) {
      const match = (collections ?? []).find(
        (c) => normalizeKey(c.name) === normalizeKey(raw.collection) && (c.category === null || c.category === cat.name)
      );
      if (match) collection = match.name;
      else problems.push(`el grupo «${raw.collection}» no existe para ${cat.name}`);
    }

    const price = parsePrice(raw.price);
    if (!price.ok) problems.push(`precio «${raw.price}» no válido`);

    const inStock = parseYesNo(raw.inStock, true);
    if (inStock === null) problems.push(`disponible «${raw.inStock}» debe ser sí o no`);
    const isFeatured = parseYesNo(raw.isFeatured, false);
    if (isFeatured === null) problems.push(`novedades «${raw.isFeatured}» debe ser sí o no`);

    const photoNames = (raw.photos ?? '')
      .split('|')
      .map((p) => p.trim())
      .filter(Boolean);
    if (photoNames.length === 0) problems.push('falta al menos una foto');
    if (photoNames.length > MAX_IMAGES) problems.push(`más de ${MAX_IMAGES} fotos`);
    const photoPaths = [];
    for (const photo of photoNames) {
      const ext = extname(photo).toLowerCase();
      if (ext === '.heic' || ext === '.heif') {
        problems.push(`${photo}: las fotos HEIC no se pueden leer, expórtala a JPG`);
        continue;
      }
      if (!PHOTO_EXTS.has(ext)) {
        problems.push(`${photo}: formato no admitido (usa JPG, PNG o WEBP)`);
        continue;
      }
      const real = files.get(photo.toLowerCase());
      if (!real) problems.push(`no encuentro la foto ${photo} en la carpeta`);
      else photoPaths.push(join(folder, real));
    }

    const id = cat && name ? baseProductId(cat.prefix, name) : null;
    let skip = null;
    if (id && existingIds.has(id)) skip = `ya existe una pieza con id ${id}`;
    else if (id && seenIds.has(id)) problems.push(`otra fila del CSV tiene el mismo nombre y categoría (${id})`);
    if (id) seenIds.add(id);

    if (problems.length) errors.push({ line, name, problems });
    else
      pieces.push({
        line,
        id,
        name,
        description: raw.description ?? '',
        category: cat.name,
        collection,
        price: price.price,
        inStock,
        isFeatured,
        photoPaths,
        skip,
      });
  }

  if (errors.length) {
    console.log(`\nHay ${errors.length} fila(s) con problemas. No se ha importado nada:\n`);
    for (const e of errors) console.log(`  Línea ${e.line} (${e.name || 'sin nombre'}): ${e.problems.join('; ')}`);
    process.exit(1);
  }

  // --- 2. Comprimir las fotos (también en la prueba, para ver los pesos) ---
  for (const piece of pieces) {
    if (piece.skip) continue;
    piece.photos = [];
    for (const path of piece.photoPaths) piece.photos.push(await compressPhoto(path));
  }

  console.log('');
  for (const p of pieces) {
    if (p.skip) {
      console.log(`  Línea ${p.line} · ${p.name}: SE SALTA (${p.skip})`);
      continue;
    }
    const sizes = p.photos.map((b) => kb(b.length)).join(', ');
    console.log(
      `  Línea ${p.line} · ${p.id} · ${p.category}${p.collection ? ` / ${p.collection}` : ''} · ` +
        `${p.photos.length} foto(s): ${sizes}${p.isFeatured ? ' · Novedades' : ''}${p.inStock ? '' : ' · Agotada'}`
    );
  }

  const toImport = pieces.filter((p) => !p.skip);
  if (dryRun) {
    console.log(`\nPrueba correcta: se importarían ${toImport.length} pieza(s)${publish ? ' visibles' : ' ocultas'}.`);
    console.log('Ojo: la prueba no ve las piezas ocultas; la importación real vuelve a comprobar los ids.');
    return;
  }
  if (toImport.length === 0) {
    console.log('\nNo hay piezas nuevas que importar.');
    return;
  }

  // --- 3. Importar. En orden inverso: cada pieza nueva va la primera de su categoría,
  //        así la primera fila del CSV acaba arriba del todo, como en la hoja.
  let ok = 0;
  const failed = [];
  for (const p of [...toImport].reverse()) {
    const uploaded = [];
    try {
      for (const buffer of p.photos) {
        const path = `productos/${randomUUID()}.webp`;
        const { error } = await supabase.storage
          .from(BUCKET)
          .upload(path, buffer, { contentType: 'image/webp', cacheControl: '31536000', upsert: false });
        if (error) throw new Error(`subiendo una foto: ${error.message}`);
        uploaded.push(path);
      }
      const { error } = await supabase.rpc('admin_save_product', {
        p_id: p.id,
        p_is_new: true,
        p_name: p.name,
        p_description: p.description,
        p_category: p.category,
        p_collection: p.collection,
        p_in_stock: p.inStock,
        p_is_visible: publish,
        p_is_featured: p.isFeatured,
        p_price: p.price,
        p_images: uploaded,
      });
      if (error) throw new Error(`guardando la pieza: ${error.message}`);
      ok++;
      console.log(`  ✓ ${p.id}`);
    } catch (err) {
      // Sin la pieza guardada, sus fotos sobran: se borran del bucket
      if (uploaded.length) await supabase.storage.from(BUCKET).remove(uploaded);
      failed.push({ p, message: err.message });
      console.log(`  ✗ ${p.id}: ${err.message}`);
    }
  }

  await supabase.auth.signOut();
  console.log(`\nImportadas ${ok} de ${toImport.length} pieza(s)${publish ? ', visibles' : ', ocultas'}.`);
  if (failed.length) console.log('Las que han fallado no se han guardado: corrige y vuelve a ejecutar (las ya importadas se saltan).');
  console.log(
    publish
      ? 'La web las mostrará en menos de una hora (o al momento si se guarda cualquier pieza desde el panel).'
      : 'Revísalas en /panel y marca «Sí, que se vea» en cada una para publicarlas.'
  );
  if (failed.length) process.exit(1);
}

main().catch((err) => {
  console.error(`\nError: ${err.message}`);
  process.exit(1);
});
