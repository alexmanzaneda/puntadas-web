-- =============================================================================
-- Puntadas BCN · Reseñas de clientes
-- Ejecutar en: Supabase → SQL Editor (después de la 005)
-- =============================================================================
-- Cada fila es un enlace (/opinion/<token>) que se manda a un cliente y sirve para una sola reseña:
--   invited   enlace creado, el cliente todavía no ha escrito
--   pending   reseña recibida, por revisar en el panel
--   approved  aprobada (se podrá enseñar en la web)
--   rejected  rechazada (spam, insultos…)
-- El público no lee ni escribe la tabla: solo puede usar las dos funciones de abajo, y con un token válido.
-- Solo añade cosas nuevas: es compatible con el código desplegado.
-- =============================================================================

create table public.reviews (
  id             uuid primary key default gen_random_uuid(),
  token          text not null unique check (token ~ '^[0-9a-f]{24}$'),
  customer_label text not null check (length(trim(customer_label)) between 1 and 80),  -- interno: a quién se mandó
  product_id     text references public.products (id) on delete set null on update cascade,  -- null = pieza a medida
  status         text not null default 'invited' check (status in ('invited', 'pending', 'approved', 'rejected')),
  -- Lo que escribe el cliente
  author_name    text check (length(author_name) between 1 and 50),   -- ya con la inicial: «Marta G.»
  body           text check (length(body) between 1 and 600),
  rating         smallint check (rating between 1 and 5),
  photo_path     text,                                                -- archivo del bucket review-photos
  consent_at     timestamptz,                                         -- cuándo dio permiso para publicarla
  submitted_at   timestamptz,
  created_at     timestamptz not null default now(),
  -- Una reseña recibida siempre está completa y con permiso
  check (
    status = 'invited'
    or (author_name is not null and body is not null and rating is not null
        and consent_at is not null and submitted_at is not null)
  )
);

comment on table public.reviews is 'Reseñas de clientes. Solo administradores; el cliente escribe la suya con submit_review().';

create index reviews_status_idx on public.reviews (status, submitted_at desc);

alter table public.reviews enable row level security;

-- El panel crea enlaces, cambia el estado y borra. Lo que escribió el cliente no se puede editar.
revoke all on public.reviews from anon, authenticated;
grant select, delete on public.reviews to authenticated;
grant insert (token, customer_label, product_id) on public.reviews to authenticated;
grant update (status) on public.reviews to authenticated;

create policy "reviews: solo admin"
  on public.reviews for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));


-- -----------------------------------------------------------------------------
-- Página del cliente: qué enseñar al abrir el enlace
-- security definer: el cliente no tiene permisos sobre la tabla. Sin filas = el enlace no existe.
-- -----------------------------------------------------------------------------
create or replace function public.get_review_invite(p_token text)
returns table (is_open boolean, product_name text, product_image text)
language sql
stable
security definer
set search_path = ''
as $$
  select
    r.status = 'invited',
    p.name,
    (select i.path from public.product_images i
      where i.product_id = p.id order by i.position limit 1)
  from public.reviews r
  left join public.products p on p.id = r.product_id
  where r.token = p_token;
$$;

revoke execute on function public.get_review_invite(text) from public;
grant execute on function public.get_review_invite(text) to anon, authenticated;


-- -----------------------------------------------------------------------------
-- Página del cliente: enviar la reseña. Devuelve false si el enlace no existe o ya se usó.
-- -----------------------------------------------------------------------------
create or replace function public.submit_review(
  p_token       text,
  p_author_name text,
  p_body        text,
  p_rating      integer,
  p_photo_path  text,
  p_consent     boolean
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_consent is not true then
    raise exception 'Falta el permiso para publicar la reseña';
  end if;

  -- La foto tiene que haberse subido con este mismo enlace
  if p_photo_path is not null and not exists (
    select 1 from storage.objects o
     where o.bucket_id = 'review-photos'
       and o.name = p_photo_path
       and split_part(o.name, '/', 1) = p_token
  ) then
    raise exception 'La foto no corresponde a este enlace';
  end if;

  update public.reviews
     set author_name  = trim(p_author_name),
         body         = trim(p_body),
         rating       = p_rating,
         photo_path   = p_photo_path,
         consent_at   = now(),
         submitted_at = now(),
         status       = 'pending'
   where token = p_token and status = 'invited';

  return found;
end;
$$;

revoke execute on function public.submit_review(text, text, text, integer, text, boolean) from public;
grant execute on function public.submit_review(text, text, text, integer, text, boolean) to anon, authenticated;


-- -----------------------------------------------------------------------------
-- Fotos de las reseñas: bucket PRIVADO (una foto sin revisar no puede tener dirección pública).
-- El panel las enseña con enlaces firmados que caducan.
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', false, 5 * 1024 * 1024, array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Ruta: <token>/<nombre>.webp. Solo con un enlace sin usar y como mucho 5 archivos por enlace (reintentos).
create or replace function public.can_upload_review_photo(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_path ~ '^[0-9a-f]{24}/[A-Za-z0-9-]+\.(webp|jpg)$'
     and exists (
       select 1 from public.reviews r
        where r.token = split_part(p_path, '/', 1) and r.status = 'invited'
     )
     and (
       select count(*) from storage.objects o
        where o.bucket_id = 'review-photos'
          and split_part(o.name, '/', 1) = split_part(p_path, '/', 1)
     ) < 5;
$$;

revoke execute on function public.can_upload_review_photo(text) from public;
grant execute on function public.can_upload_review_photo(text) to anon, authenticated;

create policy "review-photos: subida con enlace"
  on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'review-photos' and public.can_upload_review_photo(name));

create policy "review-photos: lectura admin"
  on storage.objects for select to authenticated
  using (bucket_id = 'review-photos' and (select public.is_admin()));

create policy "review-photos: borrado admin"
  on storage.objects for delete to authenticated
  using (bucket_id = 'review-photos' and (select public.is_admin()));
