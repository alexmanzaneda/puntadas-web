---
name: importar-piezas
description: Importar o subir muchas piezas (productos) a la vez al catálogo de Supabase desde una carpeta con un CSV y sus fotos. Úsala cuando alguien quiera añadir productos en bloque, en lote o de golpe, migrar fotos nuevas de una sesión, o cargar una colección entera desde el ordenador. No sirve para editar piezas que ya existen (eso se hace en /panel).
---

# Importar piezas en bloque

Las piezas viven en **Supabase**. Para añadir muchas a la vez se usa `scripts/import-products.mjs`, que hace exactamente lo mismo que el panel (`/panel`): comprime cada foto a webp (≤ 300 KB, 1600 px de lado largo), la sube al bucket `product-images` y guarda la pieza con `admin_save_product()` en una sola operación.

## Lo que NO se hace nunca

- **No ejecutar `supabase/seed.sql` ni `scripts/generate-seed.mjs`**: sobrescriben las piezas existentes y se pierde lo que la propietaria haya cambiado en el panel.
- **No insertar piezas con SQL a mano** (ni en el SQL Editor ni con un conector de Supabase): se saltaría la compresión de fotos y las comprobaciones.
- **No usar la clave `service_role` / secret**: el script entra con un usuario administrador para que manden los permisos de la base de datos.
- **No pedir, escribir ni guardar la contraseña.** La importación real la ejecuta la persona en su terminal; Claude solo ejecuta la prueba (`--dry-run`), que no pide contraseña.
- No añadir fotos a `public/images/`: eso es solo para las fotos antiguas del repo.

## Pasos

### 1. Preparar la carpeta

Una carpeta **fuera del repo** (para no subir fotos a git) con:

- `piezas.csv`: copia de [plantilla.csv](plantilla.csv). Se puede rellenar en Excel o Google Sheets y exportar como CSV; el separador puede ser `;` o `,`.
- Las fotos, con los nombres que aparecen en la columna `fotos`. Admite JPG, PNG, WEBP y AVIF. **Las HEIC del iPhone no**: hay que exportarlas a JPG (en el Mac: abrir con Vista Previa → Exportar; en Windows: Fotos → Guardar como).

### 2. Rellenar `piezas.csv`

| Columna | Obligatoria | Qué poner |
|---|---|---|
| `nombre` | Sí | Corto, como en la web: `Tote Otoño`. El id de la URL se genera solo a partir de él (`bolso-tote-otono`) |
| `categoria` | Sí | `Bolso`, `Neceser`, `Correa` o `Accesorio` (también vale en plural) |
| `fotos` | Sí | Nombres de archivo separados por `\|`, en orden: la primera es la principal. Máximo 10 |
| `descripcion` | No | La tela, el tamaño, el forro… En castellano, tono cercano y sin superlativos (ver `DESIGN.md` §9) |
| `grupo` | No | El filtro de la categoría, tiene que existir ya: `Totes`, `Ganchillo`, `Denim`, `Correas móvil`… |
| `precio` | No | Solo el número (`35` o `35,50`). Es interno: nunca sale en la web |
| `disponible` | No | `sí` (por defecto) o `no` para marcarla agotada |
| `novedades` | No | `sí` para que salga en Novedades de la portada (salen las 4 más recientes). Por defecto `no` |

Ejemplo:

```csv
nombre;categoria;descripcion;grupo;precio;fotos;disponible;novedades
Tote Lino;Bolso;Tote de lino crudo con asas de cinta y forro de rayas.;Totes;38;tote-lino.jpg|tote-lino-detalle.jpg;sí;sí
Neceser Flores;Neceser;Neceser forrado de flores pequeñas en azul.;;22,50;neceser-flores.jpg;;
```

Para piezas que ya existen no se usa este script: se editan en `/panel`. Si una fila tiene el mismo nombre y categoría que una pieza existente, **se salta** (nunca se sobrescribe), así que se puede volver a ejecutar sin duplicar.

### 3. Prueba (la puede ejecutar Claude)

```bash
node scripts/import-products.mjs "<ruta de la carpeta>" --dry-run
```

Comprueba todas las filas **antes** de subir nada: columnas, categorías, grupos, precios, que cada foto exista y se pueda leer. Muestra el id que tendrá cada pieza y el peso de cada foto ya comprimida. Si hay un solo error, no importa nada: corregir el CSV y repetir.

La prueba usa la clave pública, así que solo ve las piezas visibles; la importación real vuelve a comprobar también las ocultas.

### 4. Importación (la ejecuta la persona, no Claude)

Decirle que ejecute en su terminal (PowerShell en Windows):

```bash
node scripts/import-products.mjs "<ruta de la carpeta>"
```

Pide el correo y la contraseña de su usuario administrador (la contraseña no se ve al escribirla). Por defecto las piezas entran **ocultas**. Con `--publicar` entran ya visibles; solo si las fotos y los textos ya están revisados.

Requisitos: `.env.local` con `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (ver `.env.example`), `npm install` hecho, y que su correo esté en la tabla `admins` (ver `supabase/README.md`).

### 5. Revisar y publicar

En `/panel`, cada pieza importada aparece arriba de su categoría con «No se ve en la web». Abrirla, revisar fotos y textos y marcar «Sí, que se vea». Al guardar desde el panel, la web se actualiza al momento.

## Si algo falla

- **«No se ha podido entrar»**: correo o contraseña incorrectos, o el usuario no tiene *Auto Confirm*.
- **«Esa cuenta no es administradora»**: falta su fila en `admins` (ver `supabase/README.md`).
- **Una pieza falla y otras no**: las que fallan no se guardan y sus fotos se borran del bucket. Se corrige y se vuelve a ejecutar; las ya importadas se saltan solas.
- **Un grupo no existe**: los grupos nuevos son un cambio de datos en `collections`. Proponer una migración en `supabase/migrations/` para que la revisen y apliquen, no crearlo a mano.
