-- =============================================================================
-- Puntadas BCN · Piezas destacadas en "Novedades" (home)
-- Ejecutar en: Supabase → SQL Editor (3º, después del bucket de imágenes)
-- =============================================================================
-- Sustituye a la lista NEW_ARRIVAL_IDS escrita a mano en src/app/page.tsx:
-- la propietaria marcará "Mostrar en Novedades" desde el panel.
-- La home enseña las cuatro primeras destacadas, las más recientes primero.
-- =============================================================================

alter table public.products
  add column is_featured boolean not null default false;

comment on column public.products.is_featured is 'true → aparece en "Novedades" de la home.';

create index products_featured_idx on public.products (created_at desc) where is_visible and is_featured;

-- La vista del catálogo expone la nueva columna (al final: create or replace solo permite añadir columnas detrás)
create or replace view public.catalog
with (security_invoker = true)
as
select
  p.id,
  p.name,
  p.description,
  p.category,
  p.collection,
  p.in_stock,
  p.sort_order,
  p.created_at,
  p.updated_at,
  coalesce(
    (select array_agg(i.path order by i.position)
       from public.product_images i
      where i.product_id = p.id),
    '{}'
  ) as images,
  p.is_featured
from public.products p
where p.is_visible;

grant select on public.catalog to anon, authenticated;
