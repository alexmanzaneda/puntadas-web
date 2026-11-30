// Genera supabase/seed.sql a partir de src/data/products.ts.
// Uso: node scripts/generate-seed.mjs
//
// Solo sirve mientras products.ts sea la fuente de verdad. Cuando la web lea de Supabase,
// los productos se gestionan desde el panel y este script deja de usarse.

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// Categorías fijas: deben coincidir con src/lib/categories.ts (rutas /catalogue/<slug>)
const categories = [
  { name: 'Bolso', slug: 'bolsos', label: 'Bolsos' },
  { name: 'Neceser', slug: 'neceseres', label: 'Neceseres' },
  { name: 'Correa', slug: 'correas', label: 'Correas' },
  { name: 'Accesorio', slug: 'accesorios', label: 'Accesorios' },
];

// Mismo patrón que el check de public.products.id
const ID_PATTERN = /^[a-z0-9áéíóúüñ]+(-[a-z0-9áéíóúüñ]+)*$/;
const FEATURED_SHOWN = 4; // la home enseña cuatro

// --- Cargar products.ts (se transpila a JS; el import de tipos desaparece) ---
async function loadProducts() {
  const source = await readFile(join(root, 'src/data/products.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const tmp = join(tmpdir(), `puntadas-products-${Date.now()}.mjs`);
  await writeFile(tmp, outputText);
  return (await import(pathToFileURL(tmp).href)).products;
}

// --- Novedades actuales: NEW_ARRIVAL_IDS de src/lib/catalog.ts (rama local) ---
async function loadFeaturedIds() {
  const page = await readFile(join(root, 'src/lib/catalog.ts'), 'utf8');
  const match = page.match(/NEW_ARRIVAL_IDS\s*=\s*\[([\s\S]*?)\]/);
  if (!match) throw new Error('No encuentro NEW_ARRIVAL_IDS en src/lib/catalog.ts');
  return [...match[1].matchAll(/'([^']+)'/g)].map((m) => m[1]).slice(0, FEATURED_SHOWN);
}

// --- Utilidades SQL ---
const q = (value) => (value === null || value === undefined ? 'null' : `'${String(value).replace(/'/g, "''")}'`);
const num = (value) => (value === null || value === undefined ? 'null' : Number(value).toFixed(2));
const rows = (list) => list.map((r) => `  (${r.join(', ')})`).join(',\n');

function validate(products, featuredIds) {
  const errors = [];
  const ids = new Set();
  const categoryNames = new Set(categories.map((c) => c.name));

  for (const p of products) {
    if (!ID_PATTERN.test(p.id)) errors.push(`id no válido: ${p.id}`);
    if (ids.has(p.id)) errors.push(`id repetido: ${p.id}`);
    ids.add(p.id);
    if (!p.name?.trim()) errors.push(`${p.id}: sin nombre`);
    if (!categoryNames.has(p.category)) errors.push(`${p.id}: categoría desconocida ${p.category}`);
    if (!p.images?.length) errors.push(`${p.id}: sin imágenes`);
    for (const img of p.images ?? []) {
      if (!img.startsWith('/images/')) errors.push(`${p.id}: imagen fuera de /images/: ${img}`);
    }
  }
  for (const id of featuredIds) if (!ids.has(id)) errors.push(`Novedad que no existe: ${id}`);

  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
}

// Colecciones (filtros) en el orden en que aparecen, "Nueva colección" la primera.
// Si todas sus piezas son de la misma categoría se asocia a ella; si no, null (sirve para cualquiera).
function buildCollections(products) {
  const byName = new Map();
  for (const p of products) {
    if (!p.type) continue;
    if (!byName.has(p.type)) byName.set(p.type, new Set());
    byName.get(p.type).add(p.category);
  }
  const names = [...byName.keys()].sort((a, b) => (a === 'Nueva colección' ? -1 : b === 'Nueva colección' ? 1 : 0));
  return names.map((name, i) => {
    const cats = [...byName.get(name)];
    return { name, category: cats.length === 1 ? cats[0] : null, isFeatured: name === 'Nueva colección', sortOrder: (i + 1) * 10 };
  });
}

const products = await loadProducts();
const featuredIds = await loadFeaturedIds();
validate(products, featuredIds);

const collections = buildCollections(products);
const featured = new Set(featuredIds);
const imageCount = products.reduce((n, p) => n + p.images.length, 0);
const idList = products.map((p) => q(p.id)).join(', ');

const sql = `-- =============================================================================
-- Puntadas BCN · Datos iniciales
-- GENERADO por scripts/generate-seed.mjs desde src/data/products.ts: no editar a mano.
-- Ejecutar en: Supabase → SQL Editor (4º, después de las migraciones 001, 002 y 003)
-- ${products.length} productos · ${imageCount} imágenes · ${collections.length} colecciones
-- Idempotente: se puede volver a ejecutar sin duplicar.
-- =============================================================================

begin;

insert into public.categories (name, slug, label, sort_order) values
${rows(categories.map((c, i) => [q(c.name), q(c.slug), q(c.label), (i + 1) * 10]))}
on conflict (name) do update set slug = excluded.slug, label = excluded.label, sort_order = excluded.sort_order;

insert into public.collections (name, category, is_featured, sort_order) values
${rows(collections.map((c) => [q(c.name), q(c.category), c.isFeatured, c.sortOrder]))}
on conflict (name) do update set category = excluded.category, is_featured = excluded.is_featured, sort_order = excluded.sort_order;

insert into public.products (id, name, description, category, collection, in_stock, is_visible, is_featured, sort_order) values
${rows(products.map((p, i) => [q(p.id), q(p.name), q(p.description ?? ''), q(p.category), q(p.type), Boolean(p.inStock), true, featured.has(p.id), (i + 1) * 10]))}
on conflict (id) do update set name = excluded.name, description = excluded.description, category = excluded.category,
  collection = excluded.collection, in_stock = excluded.in_stock, is_featured = excluded.is_featured, sort_order = excluded.sort_order;

-- Imágenes antiguas (servidas desde /public del repo): se reemplazan; las subidas al bucket no se tocan
delete from public.product_images where product_id in (${idList}) and path like '/images/%';
insert into public.product_images (product_id, path, alt, position) values
${rows(products.flatMap((p) => p.images.map((img, i) => [q(p.id), q(img), q(p.name), i])))};

-- Precio interno (bajo consulta): solo lo ven los administradores
insert into public.product_private (product_id, price) values
${rows(products.map((p) => [q(p.id), num(p.price)]))}
on conflict (product_id) do update set price = excluded.price;

commit;
`;

await writeFile(join(root, 'supabase/seed.sql'), sql);
console.log(
  `seed.sql generado: ${products.length} productos, ${imageCount} imágenes, ${collections.length} colecciones, ` +
    `${featuredIds.length} novedades.`
);
