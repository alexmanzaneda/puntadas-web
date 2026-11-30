-- =============================================================================
-- Puntadas BCN · Arreglo: la web (anon) no podía leer el catálogo
-- Ejecutar en: Supabase → SQL Editor (después de la 003)
-- =============================================================================
-- Las políticas de lectura de products y product_images eran
--   using (is_visible or (select public.is_admin()))
-- para anon y authenticated a la vez. Postgres evalúa is_admin() también para anon,
-- que no tiene permiso para ejecutarla → "permission denied for function is_admin".
-- Se separan: anon solo ve lo visible (sin llamar a is_admin) y los usuarios con
-- sesión ven además lo oculto si son administradores.
-- =============================================================================

-- products
drop policy "products: lectura pública de visibles" on public.products;

create policy "products: lectura pública de visibles"
  on public.products for select to anon
  using (is_visible);

create policy "products: lectura con sesión"
  on public.products for select to authenticated
  using (is_visible or (select public.is_admin()));

-- product_images (visibles si su producto lo es)
drop policy "product_images: lectura pública" on public.product_images;

create policy "product_images: lectura pública"
  on public.product_images for select to anon
  using (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.is_visible
    )
  );

create policy "product_images: lectura con sesión"
  on public.product_images for select to authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_id and (p.is_visible or (select public.is_admin()))
    )
  );
