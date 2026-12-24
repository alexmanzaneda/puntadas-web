# Supabase · Puntadas BCN

Proyecto `puntadasbcn` (organización de Sara, plan gratuito). No hay integración con GitHub ni CLI enlazada: **los scripts se aplican a mano en el SQL Editor** del panel de Supabase.

## Solo hay una base de datos: la real

No existe una base de datos de pruebas. `npm run dev` en local, los previews de Vercel y puntadasbcn.com usan **este mismo proyecto**:

- Una pieza guardada desde el panel en `localhost` o en un preview es una pieza real. Para probar, déjala **oculta** («No, ocultarla») y reutilízala en la siguiente prueba (el panel no borra piezas); nunca borres datos ni ejecutes la seed «para probar».
- Una migración aplicada en el SQL Editor afecta al momento a la web en producción, aunque su código siga en una rama. Tiene que ser **compatible con el código desplegado**: añadir columnas o funciones sí; quitar o renombrar lo que el código usa, solo cuando ese código ya esté desplegado.
- Cambiar código en una rama no cambia puntadasbcn.com: solo se despliega `main`.

Las piezas se crean y editan en el panel (`/panel`); muchas a la vez, con la skill `importar-piezas` (`.claude/skills/importar-piezas/SKILL.md`).

## Historial de scripts aplicados

Aplicados a mano en noviembre de 2026, en este orden, salvo los marcados como pendientes. **No volver a ejecutar los aplicados.**

| # | Archivo | Qué hace |
|---|---|---|
| 1 | `migrations/20261023000001_catalog_schema.sql` | Tablas, RLS, función `is_admin()` y vista `catalog` |
| 2 | `migrations/20261023000002_storage_product_images.sql` | Bucket `product-images` y sus permisos |
| 3 | `migrations/20261127000003_featured_products.sql` | Columna `is_featured` (Novedades de la home) y vista `catalog` actualizada |
| 4 | `migrations/20261127000004_fix_public_read_policies.sql` | Arreglo: la web (anon) no podía leer el catálogo |
| 5 | `migrations/20261127000005_admin_save_product.sql` | Función `admin_save_product()`: el panel guarda cada pieza en una sola operación |
| 6 | `seed.sql` | Carga inicial desde `src/data/products.ts`. **Ya ejecutada: no repetir**, sobrescribe lo editado en el panel |
| 7 | `migrations/20261224000006_reviews.sql` | **Pendiente de aplicar.** Reseñas de clientes: tablas `reviews` y `review_link`, funciones de la página del cliente y bucket privado `review-photos` |

Para aplicar una migración nueva: abre el archivo, copia todo, pégalo en **SQL Editor → New query → Run**. Si falla, no sigas con la siguiente.

## Comprobación rápida

Los recuentos son los de la carga inicial; cambian en cuanto se añaden piezas.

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
- `review_link`: una sola fila con el enlace que se manda a todos los clientes (`/opinion/<token>`). Se cambia desde el panel y el anterior deja de funcionar.
- `reviews`: reseñas de la marca, no de una pieza. Solo admins: el cliente usa `is_review_link()` y `submit_review()`. El texto del cliente no se puede editar, solo aprobar, rechazar o borrar. `full_name` es interno: en la web solo `author_name` («Marta G.»).
- Freno contra el spam, en la base de datos: 20 reseñas y 30 fotos cada 24 horas entre todos.
- Las fotos de reseñas van al bucket **privado** `review-photos` y el panel las enseña con enlaces firmados. Para sacarlas en la web habrá que dar lectura pública solo a las aprobadas.

## Cambios futuros del esquema

Nuevo archivo en `migrations/` con fecha delante (`AAAAMMDDHHMMSS_descripcion.sql`). Nunca editar un archivo ya aplicado: crea otro que haga el cambio. Así el día que enlacemos la CLI (`supabase link` + `supabase db push`) el historial ya está listo.

`seed.sql` y `scripts/generate-seed.mjs` son solo historia de la carga inicial: la fuente de verdad es la base de datos. Se borrarán, junto con `src/data/products.ts`, cuando producción lea de Supabase.
