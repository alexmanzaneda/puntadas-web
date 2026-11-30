# Supabase · Puntadas BCN

Proyecto `puntadasbcn` (organización de Sara, plan gratuito). No hay integración con GitHub ni CLI enlazada: **los scripts se aplican a mano en el SQL Editor** del panel de Supabase.

## Orden de ejecución (primera vez)

| # | Archivo | Qué hace |
|---|---|---|
| 1 | `migrations/20261023000001_catalog_schema.sql` | Tablas, RLS, función `is_admin()` y vista `catalog` |
| 2 | `migrations/20261023000002_storage_product_images.sql` | Bucket `product-images` y sus permisos |
| 3 | `migrations/20261127000003_featured_products.sql` | Columna `is_featured` (Novedades de la home) y vista `catalog` actualizada |
| 4 | `migrations/20261127000004_fix_public_read_policies.sql` | Arreglo: la web (anon) no podía leer el catálogo |
| 5 | `migrations/20261127000005_admin_save_product.sql` | Función `admin_save_product()`: el panel guarda cada pieza en una sola operación |
| 6 | `seed.sql` | Carga los productos actuales de `src/data/products.ts` (se puede repetir sin duplicar) |

Abre cada archivo, copia todo, pégalo en **SQL Editor → New query → Run**. Si uno falla, no sigas con el siguiente.

## Comprobación rápida

```sql
select category, count(*) from public.catalog group by category;   -- 29 Bolso · 15 Neceser · 19 Correa · 12 Accesorio
select count(*) from public.product_images;                         -- 94
select id from public.catalog where is_featured;                  -- 4 novedades
```

Comprueba también que el precio **no** es accesible públicamente: en *Table Editor → product_private* debe aparecer el candado de RLS activo, sin políticas para `anon`.

## Dar acceso de administrador (propietaria y devs)

El panel (`/panel`) se entra con **correo y contraseña**.

1. *Authentication → Users → Add user → Create new user*: correo, contraseña (12 caracteres o más; mejor una frase fácil de recordar que algo raro) y marcar **Auto Confirm User**.
2. En el SQL Editor:

```sql
insert into public.admins (user_id, name)
select id, 'Nombre' from auth.users where email = 'correo@ejemplo.com';
```

3. La primera vez que entre desde su móvil, que acepte **guardar la contraseña** cuando el móvil lo ofrezca. La sesión queda abierta: no tendrá que volver a escribirla.

**Si olvida la contraseña:** borrar el usuario en *Authentication → Users*, crearlo otra vez con una nueva y repetir el `insert` en `admins` (al borrarlo, su fila de `admins` desaparece sola). Cuando haya SMTP propio se podrá añadir "¿Has olvidado la contraseña?".

Ajustes recomendados en *Authentication*:
- *Sign In / Providers → desactivar "Allow new users to sign up"*: solo entran los usuarios creados a mano.
- *Providers → Email → Minimum password length*: 12.

## Modelo

- `products`: ficha pública. `id` = slug de la URL `/product/<id>` → **no cambiarlo**.
- `product_images.path`: `/images/...` = imagen antigua en `public/` del repo; cualquier otra ruta = archivo en el bucket `product-images`.
- `product_private`: precio y notas internas. **Solo admins** (precio bajo consulta, nunca en la web).
- `is_visible = false` oculta un producto sin borrarlo; `in_stock = false` lo muestra como *Agotado*.
- La web lee de la vista `catalog` (solo productos visibles, con sus imágenes ordenadas).

## Cambios futuros del esquema

Nuevo archivo en `migrations/` con fecha delante (`AAAAMMDDHHMMSS_descripcion.sql`). Nunca editar un archivo ya aplicado: crea otro que haga el cambio. Así el día que enlacemos la CLI (`supabase link` + `supabase db push`) el historial ya está listo.

`seed.sql` se genera desde `src/data/products.ts` con `node scripts/generate-seed.mjs` (no editarlo a mano). Cuando la web lea de Supabase, la fuente de verdad pasa a ser la base de datos y `products.ts` se elimina.
