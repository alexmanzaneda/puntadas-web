# Puntadas BCN

Web catálogo de **Puntadas**, marca pequeña de bolsos y accesorios artesanales hechos a mano en Barcelona. Producción: https://puntadasbcn.com

No es una tienda online: no hay carrito ni pago. El objetivo es enseñar las piezas y llevar al cliente a **WhatsApp / Instagram** para encargar o personalizar.

## Equipo y usuarios

- **Devs:** Alex (@alexmanzaneda) y Sara (@saravigon).
- **Propietaria de la marca:** persona mayor sin conocimientos técnicos. Cualquier herramienta pensada para ella (panel de subida de productos) debe ser extremadamente simple: móvil primero, botones grandes, pocos campos, lenguaje llano, sin jerga técnica.

## Stack

- Next.js 15 (App Router) · React 19 · TypeScript 5 · Tailwind CSS 3.4
- Hosting: **Vercel**, despliegue automático al hacer push a `main`.
- Datos: **Supabase** es la fuente de verdad del catálogo (proyecto `puntadasbcn`, cuenta de Sara, plan gratuito). `src/data/products.ts` y `supabase/seed.sql` solo sirvieron para la carga inicial: se borrarán cuando producción lea de Supabase.
  - **Solo hay una base de datos, la real**: local, previews de Vercel y producción usan el mismo proyecto. Lo que se guarda desde cualquier sitio es real (para probar, piezas ocultas) y una migración afecta al momento a producción: tiene que ser compatible con el código desplegado. Ver `supabase/README.md`.
  - Las piezas se crean y editan en el panel (`/panel`); muchas a la vez, con la skill `importar-piezas` (`scripts/import-products.mjs`). **Nunca** volver a ejecutar `seed.sql` ni `generate-seed.mjs` (sobrescriben lo editado en el panel) ni insertar piezas con SQL a mano.
  - Reseñas (de la marca, no de una pieza): un solo enlace para todos los clientes (`/opinion/<token>`), que se manda desde `/panel/resenas`; allí se aprueban o rechazan las que llegan (`src/lib/reviews.ts`). Todavía no se enseñan en la web.
  - Cambios de esquema: siempre como archivo nuevo en `supabase/migrations/`, que se revisa y se aplica a mano en el SQL Editor (ver `supabase/README.md`), **aunque tu Claude tenga acceso a Supabase** (MCP o CLI).
  - Nunca la clave `service_role` / secret en el código ni en scripts: el panel y los scripts entran con un usuario administrador y mandan las políticas RLS.
  - El precio vive en `product_private` (solo admins). La web lee de la vista `catalog`.
  - Todo el acceso a datos pasa por `src/lib/catalog.ts`. `CATALOG_SOURCE=local|supabase` elige el origen (por defecto `local`). Variables en `.env.example`.

## Comandos

```bash
npm run dev     # servidor local en http://localhost:3000
npm run build   # build de producción — ejecutar antes de dar algo por terminado
npm run lint
```

No hay tests automatizados.

## Estructura

```
src/
├── app/                    # Rutas (App Router)
│   ├── catalogue/<cat>/    # Una página por categoría → usa components/shop/CategoryPage
│   ├── product/[id]/       # Ficha de producto
│   └── <info>/             # contacto, nosotros, FAQ, devoluciones, políticas
├── components/
│   ├── layout/             # Navbar, Footer
│   ├── shop/               # ProductCard, ImageGallery, FilterButtons, ShareButton
│   └── ui/                 # Componentes base
├── data/products.ts        # Catálogo inicial (solo con CATALOG_SOURCE=local)
├── lib/                    # catalog (acceso a datos), supabase, categories, constants
└── types/index.ts          # Product, ProductCategory, ProductType
```

## Modelo de producto

Definido en `src/types/index.ts`.

- `category`: `Bolso | Neceser | Correa | Accesorio`. Cada una tiene su ruta en `src/lib/categories.ts`. **Usa siempre `getCategoryRoute()`**, no escribas rutas a mano.
- `type` (opcional): subcolección que alimenta los filtros de la página de categoría (`Ganchillo`, `Denim`, `Nueva colección`…).
- Espiral de la portada: primero las piezas marcadas como destacadas (hasta 10, las más nuevas primero; `is_featured` en Supabase, `NEW_ARRIVAL_IDS` mientras el catálogo sea local) y, si faltan, se completa hasta 10 con piezas de cada categoría. Ver `getHeroProducts()` en `src/lib/catalog.ts`.
- `id`: slug en minúsculas con guiones, con prefijo de categoría (`bolso-happy-azul1`). Es la URL de la ficha (`/product/<id>`): no cambiar ids existentes, rompería enlaces compartidos.
- `price`: en euros, **dato interno**. Los precios son *bajo consulta*: no mostrarlos nunca en la web (ni tarjetas, ni ficha, ni metadatos/JSON-LD).

## Imágenes

- Formato **webp** en `public/images/<categoria>/[subcarpeta]/`, nombres en minúsculas con guiones o guiones bajos.
- Los **originales en alta resolución NO van al repo**: viven en `C:\Users\Alex\Desktop\Personal\original-photos\puntadasbcn\` (misma estructura de carpetas). Antes de comprimir o reemplazar una imagen, asegúrate de que su original está ahí.
- Objetivo de peso: ≤ 300 KB por imagen de producto. Usa siempre `next/image`.

## Diseño

- Estamos en pleno **rediseño hacia una estética editorial de alto nivel** (referentes: Paloma Wool, Jacquemus, Loewe craft). Nada de "plantilla Tailwind": evita bordes + sombras + `rounded-lg` genéricos.
- Para cualquier trabajo visual, usa la skill de diseño del repo (`design-taste-frontend`) y, cuando exista, la skill `marca-puntadas` con la identidad cerrada (paleta, tipografías, tono).
- La identidad (paleta hueso/piedra/arena, Cormorant Garamond + DM Sans, componentes, fotos, movimiento) está en **`DESIGN.md`**: léelo antes de tocar cualquier pantalla. Todas las vistas siguen ya ese sistema.
- Todo debe verse perfecto en **móvil**: la mayoría del tráfico llega desde Instagram/WhatsApp.
- **Logo:** «puntadasbcn» (y el monograma de la aguja para etiquetas y bordados). Sus trazados viven solo en `src/lib/brand.ts`; logos, etiquetas y bordados se generan en `marca/` con `node marca/generar.mjs`. Reglas en `DESIGN.md` §11. Nunca escribir el logo con una fuente ni redibujarlo.
- **Iconos: siempre Font Awesome** (`@fortawesome/react-fontawesome`). Usar iconos es intuitivo, sobre todo en móvil. Nada de SVG dibujados a mano ni de otras librerías de iconos. **Única excepción:** los iconos de la cabecera (menú, que se transforma en la × de cerrar, y sobre de «Encargar» en `Navbar.tsx`) están dibujados a mano con línea de 1 px, porque la versión gratuita de Font Awesome no tiene estilo fino y no queremos pagar Pro.
  - Uso: `<FontAwesomeIcon icon={faEnvelope} />`, importando cada icono suelto de su paquete: `free-regular-svg-icons` (contorno, el estilo por defecto: encaja con la estética fina), `free-solid-svg-icons` (relleno, solo si no existe en contorno) y `free-brands-svg-icons` (WhatsApp, Instagram).
  - Tamaño y color con clases de Tailwind (`text-[1.25rem]`, `text-ink`); hereda el color del texto.
  - Un icono que va solo (sin texto al lado) lleva `aria-label` en su enlace o botón.
  - El CSS de Font Awesome se carga una vez en `src/app/layout.tsx` (`autoAddCss = false`): no lo importes en otros sitios.

## Futuras mejoras

Ideas valoradas y aparcadas (con lo ya decidido sobre cómo hacerlas) en **`MEJORAS.md`**. Léelo antes de proponer algo parecido.

## Idioma y tono

- Todo el contenido de la web en **castellano**. Tono cercano, cálido y artesanal; tuteo.
- Comentarios en el código: castellano. Nombres de variables/componentes: inglés.

## Git

- Commits en inglés con Conventional Commits: `feat:`, `fix:`, `perf:`, `refactor:`, `docs:`.
- Se trabaja **directamente sobre `main`** y cada push despliega a producción en Vercel: ejecuta `npm run build` antes de hacer commit.

## SEO

- Metadatos globales (título y descripción de la home) y JSON-LD `WebSite` + `Organization` en `src/app/layout.tsx`. El nombre del sitio para Google es «puntadasbcn» (con Instagram en `sameAs`).
- Cada página lleva su `title`, `description` y `alternates.canonical`.
- `src/app/sitemap.ts` genera rutas estáticas + una por producto: si añades una categoría o página, añádela también ahí.

## Contacto de la marca

- WhatsApp: `https://wa.me/34630550136` (+34 630 55 01 36). El número **no se muestra nunca** en la web: siempre enlaces o botones que abren WhatsApp. Usa siempre `src/lib/constants.ts`.
- Instagram: `@puntadasbcn` → `https://www.instagram.com/puntadasbcn/` (cualquier otro handle en el código es un error).
