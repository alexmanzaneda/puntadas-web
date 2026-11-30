-- =============================================================================
-- Puntadas BCN · Guardar una pieza desde el panel en una sola operación
-- Ejecutar en: Supabase → SQL Editor (después de la 004)
-- =============================================================================
-- El panel llama a admin_save_product() con todos los datos de la pieza. Todo ocurre
-- en una transacción: o se guarda entero (ficha, fotos en orden y precio) o nada.
-- security invoker: se ejecuta con los permisos de quien llama, así que las políticas
-- RLS siguen mandando; además se comprueba is_admin() al principio.
-- =============================================================================

create or replace function public.admin_save_product(
  p_id          text,
  p_is_new      boolean,
  p_name        text,
  p_description text,
  p_category    text,
  p_collection  text,
  p_in_stock    boolean,
  p_is_visible  boolean,
  p_is_featured boolean,
  p_price       numeric,
  p_images      text[]      -- rutas en orden; la primera es la foto principal
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Sin permiso para guardar piezas' using errcode = '42501';
  end if;

  if coalesce(array_length(p_images, 1), 0) = 0 then
    raise exception 'La pieza necesita al menos una foto';
  end if;

  if p_is_new then
    -- Las piezas nuevas aparecen las primeras de su categoría
    insert into public.products
      (id, name, description, category, collection, in_stock, is_visible, is_featured, sort_order)
    values
      (p_id, trim(p_name), coalesce(p_description, ''), p_category, p_collection,
       p_in_stock, p_is_visible, p_is_featured,
       coalesce((select min(sort_order) from public.products), 0) - 10);
  else
    update public.products
       set name        = trim(p_name),
           description = coalesce(p_description, ''),
           category    = p_category,
           collection  = p_collection,
           in_stock    = p_in_stock,
           is_visible  = p_is_visible,
           is_featured = p_is_featured
     where id = p_id;

    if not found then
      raise exception 'No existe la pieza %', p_id;
    end if;
  end if;

  -- Fotos: se reescriben en el orden recibido
  delete from public.product_images where product_id = p_id;
  insert into public.product_images (product_id, path, alt, position)
  select p_id, img.path, trim(p_name), (img.ord - 1)::smallint
    from unnest(p_images) with ordinality as img(path, ord);

  -- Precio interno (solo admins)
  insert into public.product_private (product_id, price)
  values (p_id, p_price)
  on conflict (product_id) do update set price = excluded.price;

  return p_id;
end;
$$;

revoke execute on function public.admin_save_product(text, boolean, text, text, text, text, boolean, boolean, boolean, numeric, text[]) from public, anon;
grant execute on function public.admin_save_product(text, boolean, text, text, text, text, boolean, boolean, boolean, numeric, text[]) to authenticated;
