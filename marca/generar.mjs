// Genera los archivos de marca de Puntadas a partir de los trazados de src/lib/brand.ts:
//   marca/logo/        logos sueltos (SVG) en tres tintas
//   marca/etiquetas/   el diseño de cada etiqueta a tamaño real (SVG en milímetros), para enviar al proveedor
//   marca/bordado/     el monograma (y la palabra, en grande) preparados para bordar
//   marca/Catálogo de etiquetas Puntadas.pdf   todas las etiquetas, una vez cada una, con medidas y especificaciones
// Uso, desde la raíz del repo:  node marca/generar.mjs
// Necesita Node 22.6+ (lee el .ts directamente) y Chrome o Edge para el PDF.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LABEL_TEXT, MONOGRAM, TAGLINE, WORDMARK } from '../src/lib/brand.ts';

const ROOT = dirname(fileURLToPath(import.meta.url));

// Tintas. El marrón es el de las etiquetas que ya llevan los bolsos; el crudo, el de su tela.
const INK = { marron: '#4A3428', negro: '#1C1B1A', crudo: '#EEE5D5', blanco: '#FFFFFF' };
// Combinaciones de tela de la etiqueta y tinta que se enseñan en el catálogo
const COLORWAYS = [
  { id: 'marron', name: 'Crudo y marrón', en: 'Natural base, brown ink', base: INK.crudo, ink: INK.marron, note: 'La de siempre' },
  { id: 'negro', name: 'Blanco y negro', en: 'White base, black ink', base: '#FFFFFF', ink: INK.negro, note: 'Para piezas claras' },
  { id: 'crudo', name: 'Marrón y crudo', en: 'Brown base, natural ink', base: INK.marron, ink: INK.crudo, note: 'Para piezas oscuras' },
];

const fix = (n) => +n.toFixed(3);
const made = [];
const write = (rel, content) => {
  const p = join(ROOT, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
  made.push(rel);
  return rel;
};
const svgDoc = (w, h, inner, { mm = false, title = '' } = {}) => {
  const size = mm ? `width="${fix(w)}mm" height="${fix(h)}mm"` : `width="${fix(w)}" height="${fix(h)}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fix(w)} ${fix(h)}" ${size}>${title ? `<title>${title}</title>` : ''}${inner}</svg>\n`;
};

// ---------------------------------------------------------------------------
// Piezas del logo, con su esquina superior izquierda en (0, 0), en sus propias unidades
// ---------------------------------------------------------------------------
const monogram = (color, { eye = true, threadWidth = MONOGRAM.threadWidth } = {}) => {
  // Sin ojo: la aguja es solo el primer subtrazado (el ojo es el segundo)
  const needle = eye ? MONOGRAM.needle : MONOGRAM.needle.split('Z')[0] + 'Z';
  return `<g transform="translate(2 0)"><path d="${needle}" fill="${color}" fill-rule="evenodd"/><path d="${MONOGRAM.thread}" fill="none" stroke="${color}" stroke-width="${threadWidth}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
};
const wordmark = (color) => `<path transform="translate(0.4 72.5)" d="${WORDMARK.d}" fill="${color}"/>`;
const tagline = (color) => `<path transform="translate(-7.3 71.2)" d="${TAGLINE.d}" fill="${color}"/>`;
// Un texto de LABEL_TEXT centrado en cx, con su línea base en `base` y escala s
const textAt = (t, color, s, cx, base) =>
  `<path transform="translate(${fix(cx - (t.x + t.width / 2) * s)} ${fix(base)}) scale(${fix(s)})" d="${t.d}" fill="${color}"/>`;

// Composiciones, en unidades en las que la palabra mide 100 de cuerpo (515,6 de ancho)
const LOCKUPS = {
  // Monograma encima, palabra y «HECHO A MANO» debajo, centrados: la etiqueta de siempre
  apilado: (c) => {
    const mW = 210, s = mW / MONOGRAM.width, mH = MONOGRAM.height * s;
    const yWord = mH + 26, tS = 24 / 70, tW = TAGLINE.width * tS, yTag = yWord + 100 + 22;
    return {
      w: WORDMARK.width,
      h: yTag + TAGLINE.height * tS,
      svg: `<g transform="translate(${(WORDMARK.width - mW) / 2} 0) scale(${s})">${monogram(c)}</g>` +
        `<g transform="translate(0 ${yWord})">${wordmark(c)}</g>` +
        `<g transform="translate(${(WORDMARK.width - tW) / 2} ${yTag}) scale(${tS})">${tagline(c)}</g>`,
    };
  },
  // Monograma a la izquierda y palabra a su lado; la línea base de la palabra apoya en el bucle del hilo
  horizontal: (c) => {
    const mH = 143, s = mH / MONOGRAM.height, mW = MONOGRAM.width * s, gap = 30, base = mH * (63 / 72);
    return {
      w: mW + gap + WORDMARK.width,
      h: Math.max(mH, base - 72.5 + 100),
      svg: `<g transform="scale(${s})">${monogram(c)}</g><g transform="translate(${mW + gap} ${base - 72.5})">${wordmark(c)}</g>`,
    };
  },
  palabra: (c) => ({ w: WORDMARK.width, h: WORDMARK.height, svg: wordmark(c) }),
  monograma: (c) => ({ w: MONOGRAM.width, h: MONOGRAM.height, svg: monogram(c) }),
};

// ---------------------------------------------------------------------------
// 1. Logos sueltos
// ---------------------------------------------------------------------------
for (const [name, build] of Object.entries(LOCKUPS)) {
  for (const ink of ['negro', 'marron', 'blanco']) {
    const l = build(INK[ink]);
    const pad = name === 'monograma' ? 4 : 10; // un poco de aire para que nada roce el borde
    write(`logo/puntadasbcn-${name}-${ink}.svg`,
      svgDoc(l.w + pad * 2, l.h + pad * 2, `<g transform="translate(${pad} ${pad})">${l.svg}</g>`, { title: `puntadasbcn · ${name}` }));
  }
}

// ---------------------------------------------------------------------------
// 2. Etiqueta plegada (la que se dobla sobre el borde de la pieza y se cose en la costura).
//    Una tira de dos cuadrados: cara delantera | pliegue | cara trasera, con margen de costura en los
//    extremos. Doblada por el centro, los dos extremos entran juntos en la costura.
// ---------------------------------------------------------------------------
const FACE = 25; // lado de cada cara, en mm
const SEAM = 8; // margen de costura en cada extremo, en mm

// Caras: dibujan su contenido en un cuadrado de S × S mm
const FACES = {
  // La P, sola y centrada
  monograma: (S, c) => {
    const w = S * 0.68, s = w / MONOGRAM.width, h = MONOGRAM.height * s;
    return `<g transform="translate(${fix((S - w) / 2)} ${fix((S - h) / 2)}) scale(${fix(s)})">${monogram(c)}</g>`;
  },
  // «HECHO / A MANO» en mayúsculas espaciadas, dos líneas
  hechoMayusculas: (S, c) => {
    const cap = S * 0.088, s = cap / 70, lead = cap * 1.9;
    const b1 = (S - (cap + lead)) / 2 + cap;
    return textAt(LABEL_TEXT.HECHO, c, s, S / 2, b1) + textAt(LABEL_TEXT.A_MANO, c, s, S / 2, b1 + lead);
  },
  // «hecho / a mano» en la cursiva de Cormorant, dos líneas
  hechoCursiva: (S, c) => {
    const s = (S * 0.56) / LABEL_TEXT.a_mano.width, lead = 92 * s;
    const top = -LABEL_TEXT.hecho.y * s, block = top + lead + 1.4 * s;
    const b1 = (S - block) / 2 + top;
    return textAt(LABEL_TEXT.hecho, c, s, S / 2, b1) + textAt(LABEL_TEXT.a_mano, c, s, S / 2, b1 + lead);
  },
  // «puntadasbcn» centrada
  palabra: (S, c) => {
    const w = S * 0.76, s = w / WORDMARK.width;
    return `<g transform="translate(${fix((S - w) / 2)} ${fix((S - WORDMARK.height * s) / 2)}) scale(${fix(s)})">${wordmark(c)}</g>`;
  },
  // La P con «puntadasbcn» debajo, en pequeño (como la etiqueta que se usa ahora)
  monogramaPalabra: (S, c) => {
    const mW = S * 0.52, ms = mW / MONOGRAM.width, mH = MONOGRAM.height * ms;
    const wW = S * 0.68, ws = wW / WORDMARK.width, wH = WORDMARK.height * ws, gap = S * 0.05;
    const top = (S - (mH + gap + wH)) / 2;
    return `<g transform="translate(${fix((S - mW) / 2)} ${fix(top)}) scale(${fix(ms)})">${monogram(c)}</g>` +
      `<g transform="translate(${fix((S - wW) / 2)} ${fix(top + mH + gap)}) scale(${fix(ws)})">${wordmark(c)}</g>`;
  },
};

const FOLDED = [
  { id: '1A', name: 'La P y «HECHO A MANO»', front: 'monograma', back: 'hechoMayusculas', note: 'La más clara de leer.' },
  { id: '1B', name: 'La P y «hecho a mano» en cursiva', front: 'monograma', back: 'hechoCursiva', note: 'La más artesanal: la cursiva acompaña al hilo de la P.' },
  { id: '1C', name: 'La P y «puntadasbcn»', front: 'monograma', back: 'palabra', note: 'Con el nombre, para que se pueda buscar la marca.' },
  { id: '1D', name: 'La P con el nombre y «HECHO A MANO»', front: 'monogramaPalabra', back: 'hechoMayusculas', note: 'La más parecida a la que se usa ahora, con el logo nuevo.' },
];

// La tira desplegada en mm, con o sin fondo y guías
const STRIP_W = 2 * (FACE + SEAM);
const strip = (v, ink, { base = null, guides = false } = {}) => {
  const front = `<g transform="translate(${SEAM} 0)">${FACES[v.front](FACE, ink)}</g>`;
  const back = `<g transform="translate(${SEAM + FACE} 0)">${FACES[v.back](FACE, ink)}</g>`;
  const bg = base ? `<rect width="${STRIP_W}" height="${FACE}" fill="${base}"/>` : '';
  const g = guides
    ? `<g fill="none" stroke-width="0.2"><rect x="0.1" y="0.1" width="${STRIP_W - 0.2}" height="${FACE - 0.2}" stroke="#8A8A8A"/>` +
      `<path d="M${SEAM} 0V${FACE}M${STRIP_W - SEAM} 0V${FACE}" stroke="#9A9A9A" stroke-dasharray="1 1"/>` +
      `<path d="M${SEAM + FACE} 0V${FACE}" stroke="#9A9A9A" stroke-dasharray="3 1 0.6 1"/></g>`
    : '';
  return bg + front + back + g;
};

// ---------------------------------------------------------------------------
// 3. Etiquetas planas (se cosen extendidas sobre la pieza). Medidas finales, ya terminadas.
// ---------------------------------------------------------------------------
const FLAT = [
  { id: '2A', name: 'Clásica', w: 50, h: 30, lock: 'apilado', maxW: 36, maxH: 21, use: 'Bolsos y neceseres' },
  { id: '2B', name: 'Grande', w: 70, h: 40, lock: 'apilado', maxW: 50, maxH: 29, use: 'Bolsos grandes y totes' },
  { id: '2C', name: 'Alargada', w: 60, h: 20, lock: 'horizontal', maxW: 50, maxH: 12, use: 'Costuras largas, correas anchas' },
  { id: '2D', name: 'Pequeña', w: 40, h: 15, lock: 'palabra', maxW: 30, maxH: 8, use: 'Correas y piezas pequeñas' },
  { id: '2E', name: 'Cuadrada', w: 25, h: 25, lock: 'monograma', maxW: 18, maxH: 15, use: 'Accesorios y llaveros' },
];
const flatInner = (f, ink) => {
  const l = LOCKUPS[f.lock](ink);
  const s = Math.min(f.maxW / l.w, f.maxH / l.h);
  return `<g transform="translate(${fix((f.w - l.w * s) / 2)} ${fix((f.h - l.h * s) / 2)}) scale(${fix(s)})">${l.svg}</g>`;
};

// Archivos para el proveedor: solo el diseño (fondo transparente, sin guías), a tamaño real
rmSync(join(ROOT, 'etiquetas'), { recursive: true, force: true });
const fileOf = {};
for (const v of FOLDED) {
  for (const cw of COLORWAYS) {
    const rel = `etiquetas/plegada-${v.id}-desplegada-${STRIP_W}x${FACE}mm-tinta-${cw.id}.svg`;
    write(rel, svgDoc(STRIP_W, FACE, strip(v, cw.ink), { mm: true, title: `Etiqueta plegada ${v.id} (desplegada)` }));
    if (cw.id === 'marron') fileOf[v.id] = rel;
  }
}
for (const f of FLAT) {
  for (const cw of COLORWAYS) {
    const rel = `etiquetas/plana-${f.id}-${f.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')}-${f.w}x${f.h}mm-tinta-${cw.id}.svg`;
    write(rel, svgDoc(f.w, f.h, flatInner(f, cw.ink), { mm: true, title: `Etiqueta ${f.name} ${f.w} × ${f.h} mm` }));
    if (cw.id === 'marron') fileOf[f.id] = rel;
  }
}

// ---------------------------------------------------------------------------
// 4. Bordado. El monograma es un hilo: se borda de maravilla. La aguja va sin ojo (no se puede
//    bordar tan pequeño) y el hilo con el mismo grosor en todos los tamaños (1,1 mm), como un hilo de verdad.
//    La palabra tiene trazos muy finos: solo se borda grande (15 cm o más).
// ---------------------------------------------------------------------------
const EMB_THREAD_MM = 1.1;
for (const wmm of [30, 45, 60]) {
  const s = wmm / MONOGRAM.width;
  write(`bordado/monograma-bordado-${wmm}mm.svg`,
    svgDoc(wmm, MONOGRAM.height * s, `<g transform="scale(${fix(s)})">${monogram(INK.negro, { eye: false, threadWidth: EMB_THREAD_MM / s })}</g>`, { mm: true, title: `Monograma para bordar, ${wmm} mm de ancho` }));
}
{
  const wmm = 150, s = wmm / WORDMARK.width;
  write(`bordado/palabra-bordado-${wmm}mm.svg`,
    svgDoc(wmm, WORDMARK.height * s, `<g transform="scale(${fix(s)})">${wordmark(INK.negro)}</g>`, { mm: true, title: 'puntadasbcn para bordar, 150 mm de ancho' }));
}

// ---------------------------------------------------------------------------
// 5. Catálogo para proveedores: cada variante una vez, a tamaño real y ampliada, con sus datos
// ---------------------------------------------------------------------------
const brown = COLORWAYS[0];
const svgMM = (w, h, inner, cls = '') => `<svg class="${cls}" viewBox="0 0 ${fix(w)} ${fix(h)}" width="${fix(w)}mm" height="${fix(h)}mm">${inner}</svg>`;
// Una cara sobre su tela, ampliada `scale` veces
const face = (kind, cw, scale = 2) =>
  `<svg viewBox="0 0 ${FACE} ${FACE}" width="${fix(FACE * scale)}mm" height="${fix(FACE * scale)}mm"><rect width="${FACE}" height="${FACE}" fill="${cw.base}"/>${FACES[kind](FACE, cw.ink)}<rect x="0.05" y="0.05" width="${FACE - 0.1}" height="${FACE - 0.1}" fill="none" stroke="#C9C2B6" stroke-width="${fix(0.2 / scale)}"/></svg>`;
const ruler = `<div class="ruler">${svgMM(50, 4, '<path d="M0 2h50M0 0v4M50 0v4" stroke="#1C1B1A" stroke-width="0.3" fill="none"/>')}<span>5 cm al 100 % · <i>5 cm at 100 %</i></span></div>`;
const spec = (rows) => `<table class="spec">${rows.map(([es, en, val]) => `<tr><th>${es}<small>${en}</small></th><td>${val}</td></tr>`).join('')}</table>`;
const cm = (mm) => String(mm / 10).replace('.', ',');
const pageFoot = (n) => `<div class="pfoot">puntadasbcn · Catálogo de etiquetas · ${n}</div>`;

const variantBlock = (v) => `<article class="variant">
  <h3><span>${v.id}</span> ${v.name}</h3>
  <p class="note">${v.note}</p>
  <div class="faces">
    <figure>${face(v.front, brown)}<figcaption>Delante · <i>Front</i></figcaption></figure>
    <figure>${face(v.back, brown)}<figcaption>Detrás · <i>Back</i></figcaption></figure>
  </div>
  <figure class="real">${svgMM(STRIP_W, FACE, strip(v, brown.ink, { base: brown.base, guides: true }))}<figcaption>Desplegada a tamaño real · <i>Flat, actual size</i> · ${STRIP_W} × ${FACE} mm · archivo <code>${fileOf[v.id]}</code></figcaption></figure>
</article>`;

const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Catálogo de etiquetas · Puntadas</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=DM+Sans:wght@400;500&display=block" rel="stylesheet">
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'DM Sans', Arial, sans-serif; color: #1C1B1A; font-size: 10.5pt; line-height: 1.45; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { position: relative; width: 210mm; height: 297mm; padding: 16mm 18mm 18mm; page-break-after: always; overflow: hidden; }
  .page:last-child { page-break-after: auto; }
  h1, h2, h3 { font-family: 'Cormorant Garamond', Georgia, serif; font-weight: 600; line-height: 1.1; }
  h1 { font-size: 32pt; margin: 8mm 0 2mm; }
  h2 { font-size: 21pt; margin-bottom: 1.5mm; }
  h2 small, h1 small { display: block; font-family: 'DM Sans', Arial, sans-serif; font-size: 10pt; font-weight: 400; color: #6B6660; margin-top: 1.5mm; }
  h3 { font-size: 15pt; margin-bottom: 0.5mm; }
  h3 span { font-family: 'DM Sans', Arial, sans-serif; font-size: 9pt; font-weight: 500; letter-spacing: .12em; color: #fff; background: #4A3428; padding: .4mm 1.6mm; margin-right: 2mm; vertical-align: 2pt; }
  p { max-width: 160mm; }
  .lead { font-size: 12pt; margin-top: 3mm; }
  .note { color: #6B6660; font-size: 9.5pt; margin-bottom: 3mm; }
  .logo { width: 52mm; display: block; }
  .index { margin-top: 7mm; width: 100%; border-collapse: collapse; }
  .index td { padding: 1.6mm 4mm 1.6mm 0; border-bottom: .2mm solid #E2DCD2; vertical-align: top; }
  .index td:first-child { font-weight: 500; white-space: nowrap; width: 18mm; }
  .swatches { display: flex; gap: 6mm; margin-top: 7mm; }
  .sw { display: flex; align-items: center; gap: 2.5mm; font-size: 9.5pt; }
  .sw b { display: block; width: 9mm; height: 9mm; border: .2mm solid #C9C2B6; }
  .ruler { position: absolute; left: 18mm; bottom: 12mm; display: flex; align-items: center; gap: 4mm; font-size: 8.5pt; color: #6B6660; }
  .pfoot { position: absolute; right: 18mm; bottom: 12mm; font-size: 8.5pt; color: #6B6660; }
  .spec { border-collapse: collapse; margin: 4mm 0; width: 100%; font-size: 9.5pt; }
  .spec th { text-align: left; font-weight: 500; padding: 1.4mm 5mm 1.4mm 0; width: 52mm; vertical-align: top; border-bottom: .2mm solid #E2DCD2; }
  .spec th small { display: block; font-weight: 400; font-style: italic; color: #6B6660; }
  .spec td { padding: 1.4mm 0; border-bottom: .2mm solid #E2DCD2; vertical-align: top; }
  .diagram { margin: 6mm 0 2mm; }
  .zones { display: grid; font-size: 8.5pt !important; width: ${STRIP_W * 2}mm; grid-template-columns: ${SEAM * 2}mm ${FACE * 2}mm ${FACE * 2}mm ${SEAM * 2}mm; font-size: 7.5pt; color: #6B6660; text-align: center; line-height: 1.2; margin-top: 1.5mm; }
  .zones div { padding: 0 .5mm; }
  .variant { margin-top: 7mm; }
  .faces { display: flex; gap: 8mm; }
  figure { display: flex; flex-direction: column; gap: 1.6mm; }
  figcaption { font-size: 8.5pt; color: #6B6660; }
  .real { margin-top: 4mm; }
  code { font-family: 'DM Sans', Arial, sans-serif; font-size: 8pt; color: #4A3428; }
  .cw { display: grid; gap: 7mm; margin-top: 7mm; }
  .cw > div { display: grid; grid-template-columns: auto 1fr; gap: 0 8mm; align-items: center; }
  .cw h3 { font-size: 13pt; }
  .cw .pair { display: flex; gap: 2mm; margin: 2mm 0; }
  .flat { display: grid; grid-template-columns: 1fr 1fr; gap: 9mm 10mm; margin-top: 7mm; align-items: start; }
  .flat figure { gap: 2mm; }
  .flat h3 { font-size: 13pt; }
  .tip { margin-top: 5mm; padding: 3.5mm 4mm; background: #F4EFE7; font-size: 9.5pt; }
</style></head><body>

<section class="page">
  <svg class="logo" viewBox="0 0 ${fix(LOCKUPS.apilado(INK.marron).w)} ${fix(LOCKUPS.apilado(INK.marron).h)}">${LOCKUPS.apilado(INK.marron).svg}</svg>
  <h1>Catálogo de etiquetas<small>Label catalogue · Para encargar al proveedor / For the supplier</small></h1>
  <p class="lead">Todas las etiquetas de la marca, una vez cada una, con sus medidas y lo que hay que pedir. Elige el modelo y la variante, y envía al proveedor esa página y su archivo de la carpeta <code>marca/etiquetas</code>.</p>
  <table class="index">
    <tr><td>Pág. 2</td><td><b>Modelo 1 · Etiqueta plegada</b><br>Cómo es y qué pedir · <i>Loop fold label: how it works and specs</i></td></tr>
    <tr><td>Pág. 3–4</td><td>Variantes 1A, 1B, 1C y 1D · <i>Variants</i></td></tr>
    <tr><td>Pág. 5</td><td><b>Modelo 2 · Etiquetas planas</b> · 2A a 2E · <i>Flat sew-on labels</i></td></tr>
    <tr><td>Pág. 6</td><td>Colores de tela y tinta · <i>Base and ink colours</i></td></tr>
  </table>
  <div class="swatches">
    ${COLORWAYS.map((c) => `<div class="sw"><b style="background:${c.base}"></b><b style="background:${c.ink}"></b><span>${c.name}<br><i style="color:#6B6660">${c.en}</i></span></div>`).join('')}
  </div>
  <p class="tip">Las medidas son reales si imprimes al 100 % (compruébalo con la línea de abajo). Los colores de la pantalla y de la impresora no son exactos: para el color de verdad, pide al proveedor una muestra o su referencia más cercana a <b>#4A3428</b> (marrón) y <b>#EEE5D5</b> (crudo).</p>
  ${ruler}${pageFoot(1)}
</section>

<section class="page">
  <h2>Modelo 1 · Etiqueta plegada<small>Loop fold label · Una tira con dos cuadrados que se dobla por el borde de la pieza</small></h2>
  <p>Se imprime por una sola cara una tira con los dos diseños seguidos. Se dobla por el centro y los dos extremos entran juntos en la costura: por fuera queda un cuadrado de ${cm(FACE)} cm a cada lado de la pieza.</p>
  <div class="diagram">
    <svg viewBox="0 0 ${STRIP_W} ${FACE}" width="${STRIP_W * 2}mm" height="${FACE * 2}mm">${strip(FOLDED[0], brown.ink, { base: brown.base, guides: true })}</svg>
    <div class="zones"><div>Costura<br>${SEAM} mm</div><div>Cara delantera<br><i>Front</i></div><div>Cara trasera<br><i>Back</i></div><div>Costura<br>${SEAM} mm</div></div>
    <p class="note" style="margin-top:2mm">Línea de puntos: costura · <i>seam</i>. Línea de trazo y punto, en el centro: pliegue · <i>fold</i>. Ampliada al doble; a tamaño real, en cada variante.</p>
  </div>
  ${spec([
    ['Tipo', 'Type', 'Etiqueta plegada por el centro, para coser en costura · <i>Loop fold (centre fold) label, sewn into a seam</i>'],
    ['Medida doblada', 'Folded size', `${FACE} × ${FACE} mm (también se puede pedir de 20 × 20 mm, a escala)`],
    ['Medida desplegada', 'Flat size', `${STRIP_W} × ${FACE} mm, con ${SEAM} mm de costura en cada extremo · <i>includes ${SEAM} mm seam allowance at each end</i>`],
    ['Impresión', 'Print', 'Una cara, una tinta · <i>One side, one colour</i>'],
    ['Color', 'Colour', 'Tela crudo, tinta marrón #4A3428 (otras combinaciones en la pág. 6) · <i>Natural base, brown ink</i>'],
    ['Material', 'Material', 'Algodón o satén, a elegir · <i>Cotton or satin</i>'],
    ['Orientación', 'Orientation', 'Si la etiqueta sale de lado (pliegue vertical), la cara trasera va tal cual. Si sale hacia arriba o hacia abajo (pliegue horizontal), pide que la cara trasera vaya girada 180° · <i>Side tab: back face as drawn. Top/bottom tab: rotate back face 180°.</i>'],
  ])}
  <p class="tip">El margen de costura puede variar según el proveedor (8–10 mm es lo habitual): si pide otro, se ajusta y los diseños no cambian.</p>
  ${ruler}${pageFoot(2)}
</section>

<section class="page">
  <h2>Modelo 1 · Variantes<small>Loop fold label · Variants 1A and 1B · Las caras, ampliadas al doble / faces at 2× scale</small></h2>
  ${variantBlock(FOLDED[0])}
  ${variantBlock(FOLDED[1])}
  ${ruler}${pageFoot(3)}
</section>

<section class="page">
  <h2>Modelo 1 · Variantes<small>Loop fold label · Variants 1C and 1D · Las caras, ampliadas al doble / faces at 2× scale</small></h2>
  ${variantBlock(FOLDED[2])}
  ${variantBlock(FOLDED[3])}
  ${ruler}${pageFoot(4)}
</section>

<section class="page">
  <h2>Modelo 2 · Etiquetas planas<small>Flat sew-on labels · A tamaño real / actual size · Medidas finales, ya terminadas / finished size</small></h2>
  <div class="flat">
    ${FLAT.map((f) => `<figure>
      <h3><span>${f.id}</span> ${f.name}</h3>
      ${svgMM(f.w, f.h, `<rect width="${f.w}" height="${f.h}" fill="${brown.base}"/>${flatInner(f, brown.ink)}`)}
      <figcaption>${f.w} × ${f.h} mm · ${f.use}<br><code>${fileOf[f.id]}</code></figcaption></figure>`).join('')}
  </div>
  ${spec([
    ['Impresión', 'Print', 'Una cara, una tinta · <i>One side, one colour</i>'],
    ['Acabado', 'Finish', 'Bordes doblados para coser alrededor, o corte recto: según cómo se vaya a coser · <i>Folded edges (end fold) or straight cut</i>'],
    ['Color y material', 'Colour and material', 'Como el modelo 1 · <i>Same as model 1</i>'],
  ])}
  ${ruler}${pageFoot(5)}
</section>

<section class="page">
  <h2>Colores de tela y tinta<small>Base and ink colours · Variante 1A en las tres combinaciones / variant 1A in each colourway</small></h2>
  <div class="cw">
    ${COLORWAYS.map((cw) => `<div><div class="pair">${face('monograma', cw, 1.6)}${face('hechoMayusculas', cw, 1.6)}</div>
      <div><h3>${cw.name}</h3><p class="note">${cw.en} · ${cw.note}</p><p class="note">Tela <b style="color:#1C1B1A">${cw.base.toUpperCase()}</b> · tinta <b style="color:#1C1B1A">${cw.ink.toUpperCase()}</b><br>Archivos <code>…-tinta-${cw.id}.svg</code></p></div></div>`).join('')}
  </div>
  <p class="tip">Cada diseño está en la carpeta <code>marca/etiquetas</code> en las tres tintas (marrón, negro y crudo). Los archivos llevan solo el dibujo, sin fondo: el color de la tela se pide aparte.</p>
  ${ruler}${pageFoot(6)}
</section>

</body></html>`;

write('catalogo-etiquetas.html', html);

// ---------------------------------------------------------------------------
// 6. Redes: foto de perfil de Instagram (1080 × 1080; Instagram la recorta en círculo y la enseña a
//    ~110 px). Fondo crudo y tinta marrón, como la etiqueta cosida. Todo cabe holgado dentro del círculo.
// ---------------------------------------------------------------------------
const AVATAR = 1080;
const AVATARS = {
  // El monograma solo: lo único que se lee bien a 110 px
  monograma: (ink) => {
    const mW = 680, s = mW / MONOGRAM.width, mH = MONOGRAM.height * s;
    return `<g transform="translate(${fix((AVATAR - mW) / 2)} ${fix((AVATAR - mH) / 2)}) scale(${fix(s)})">${monogram(ink)}</g>`;
  },
  // Monograma y palabra: para quien prefiera que se lea el nombre (a 110 px la palabra queda pequeña)
  apilado: (ink) => {
    const mW = 330, s = mW / MONOGRAM.width, mH = MONOGRAM.height * s;
    const wW = 600, wS = wW / WORDMARK.width, gap = 44, h = mH + gap + WORDMARK.height * wS, top = (AVATAR - h) / 2 + 10;
    return `<g transform="translate(${fix((AVATAR - mW) / 2)} ${fix(top)}) scale(${fix(s)})">${monogram(ink)}</g>` +
      `<g transform="translate(${fix((AVATAR - wW) / 2)} ${fix(top + mH + gap)}) scale(${fix(wS)})">${wordmark(ink)}</g>`;
  },
};
const AVATAR_COLORS = [
  { id: 'crudo', base: INK.crudo, ink: INK.marron },
  { id: 'marron', base: INK.marron, ink: INK.crudo },
];
const avatarSvgs = [];
for (const [name, build] of Object.entries(AVATARS)) {
  for (const c of AVATAR_COLORS) {
    avatarSvgs.push(write(`redes/instagram-perfil-${name}-${c.id}.svg`,
      svgDoc(AVATAR, AVATAR, `<rect width="${AVATAR}" height="${AVATAR}" fill="${c.base}"/>${build(c.ink)}`, { title: 'puntadasbcn · perfil de Instagram' })));
  }
}

// ---------------------------------------------------------------------------
// 7. Iconos de la web (public/): la pestaña del navegador, la pantalla de inicio del móvil y el logo
//    del JSON-LD. Fondo crudo y tinta marrón, como la foto de perfil de Instagram.
//    A 16-32 px el monograma normal se empasta (mínimo 40 px, DESIGN.md §11): en los tamaños de
//    pestaña va sin el ojo de la aguja, más ancho dentro del cuadro y con el hilo más grueso,
//    como en el bordado.
//    La pestaña va en círculo, como la foto de Instagram (en barras oscuras pesa menos que un cuadrado).
//    El icono del iPhone y logo.png, cuadrados y sin transparencias: iOS les pone sus esquinas y pinta
//    de negro lo transparente, y cada servicio recorta el logo a su manera.
// ---------------------------------------------------------------------------
const iconSvg = (size, { small = false, circle = false } = {}) => {
  // En el círculo el monograma (más ancho que alto) se encoge para que la cola del hilo no toque el borde
  const mW = size * (circle ? 0.8 : small ? 0.9 : 0.68), s = mW / MONOGRAM.width, mH = MONOGRAM.height * s;
  // Cuanto más pequeño, más grueso: a 16 px la aguja y el hilo tienen que llegar a 1 px largo.
  // La aguja engorda con un trazo de su mismo color alrededor.
  const weight = Math.min(1.6, Math.max(1, 32 / size));
  const mark = small
    ? monogram(INK.marron, { eye: false, threadWidth: 6.5 * weight })
      .replace('fill-rule="evenodd"', `fill-rule="evenodd" stroke="${INK.marron}" stroke-width="${fix(2.6 * weight)}" stroke-linejoin="round"`)
    : monogram(INK.marron);
  const base = circle
    ? `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="${INK.crudo}"/>`
    : `<rect width="${size}" height="${size}" fill="${INK.crudo}"/>`;
  return svgDoc(size, size, base +
    `<g transform="translate(${fix((size - mW) / 2)} ${fix((size - mH) / 2)}) scale(${fix(s)})">${mark}</g>`);
};
// El SVG lo usan los navegadores modernos a cualquier tamaño de pestaña
write('../public/icon.svg', iconSvg(32, { small: true, circle: true }));
const sharp = (await import('sharp')).default;
const png = (svg, size) => sharp(Buffer.from(svg), { density: 72 * 8 }).resize(size, size).png().toBuffer();
// favicon.ico con 16, 32 y 48 px (PNG dentro del ICO), para navegadores antiguos y buscadores
const icoSizes = [16, 32, 48];
const icoPngs = await Promise.all(icoSizes.map((n) => png(iconSvg(n, { small: true, circle: true }), n)));
const icoHead = Buffer.alloc(6 + 16 * icoSizes.length);
icoHead.writeUInt16LE(1, 2);
icoHead.writeUInt16LE(icoSizes.length, 4);
let icoOffset = icoHead.length;
icoSizes.forEach((n, i) => {
  const e = 6 + 16 * i;
  icoHead.writeUInt8(n, e);
  icoHead.writeUInt8(n, e + 1);
  icoHead.writeUInt16LE(1, e + 4);
  icoHead.writeUInt16LE(32, e + 6);
  icoHead.writeUInt32LE(icoPngs[i].length, e + 8);
  icoHead.writeUInt32LE(icoOffset, e + 12);
  icoOffset += icoPngs[i].length;
});
write('../public/favicon.ico', Buffer.concat([icoHead, ...icoPngs]));
// Pantalla de inicio del iPhone (iOS redondea las esquinas) y logo del JSON-LD de layout.tsx
write('../public/apple-touch-icon.png', await png(iconSvg(180), 180));
write('../public/logo.png', await png(iconSvg(512), 512));

// PDF con Chrome o Edge (sin cabeceras ni pies del navegador)
const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
];
const browser = BROWSERS.find((b) => existsSync(b));
const PDF = 'Catálogo de etiquetas Puntadas.pdf';
if (browser) {
  execFileSync(browser, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=15000',
    `--print-to-pdf=${resolve(ROOT, PDF)}`, pathToFileURL(join(ROOT, 'catalogo-etiquetas.html')).href], { stdio: 'ignore' });
  made.push(PDF);
  // PNG de las fotos de perfil (Instagram no acepta SVG)
  for (const rel of avatarSvgs) {
    const png = rel.replace(/\.svg$/, '.png');
    execFileSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--window-size=${AVATAR},${AVATAR}`,
      `--screenshot=${resolve(ROOT, png)}`, pathToFileURL(join(ROOT, rel)).href], { stdio: 'ignore' });
    made.push(png);
  }
} else {
  console.warn('No encuentro Chrome ni Edge: abre marca/catalogo-etiquetas.html y guárdalo como PDF desde el navegador.');
}

console.log(`${made.length} archivos en marca/`);
