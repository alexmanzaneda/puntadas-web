-- =============================================================================
-- Puntadas BCN · Reseñas de clientes
-- Ejecutar en: Supabase → SQL Editor (después de la 005)
-- =============================================================================
-- Hay un solo enlace (/opinion/<token>) que la propietaria manda a todos sus clientes. Las reseñas son de la
-- marca, no de una pieza, y llegan al panel para revisarlas antes de enseñarlas en la web.
--   review_link    el enlace actual. Al cambiarlo desde el panel, el anterior deja de funcionar.
--   reviews        las reseñas recibidas: pending (por revisar), approved, rejected.
--   review-photos  sus fotos, en un bucket privado.
-- El público no lee ni escribe las tablas: solo puede usar las funciones de abajo, y con el enlace actual.
-- Solo añade cosas nuevas: es compatible con el código desplegado.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Tablas
-- -----------------------------------------------------------------------------
create table public.review_link (
  id         boolean primary key default true check (id),   -- una sola fila
  token      text not null check (token ~ '^[0-9a-f]{16}$'),
  updated_at timestamptz not null default now()
);

comment on table public.review_link is 'Enlace único para dejar reseñas (/opinion/<token>). Solo administradores.';

create trigger review_link_set_updated_at
  before update on public.review_link
  for each row execute function public.set_updated_at();

-- Primer enlace, al azar
insert into public.review_link (token)
values (right(replace(gen_random_uuid()::text, '-', ''), 16));

create table public.reviews (
  id           uuid primary key default gen_random_uuid(),
  status       text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  author_name  text not null check (length(author_name) between 1 and 50),   -- lo que se publica: «Marta G.»
  full_name    text not null check (length(full_name) between 1 and 100),    -- interno: para saber qué cliente es
  body         text not null check (length(body) between 1 and 600),
  rating       smallint not null check (rating between 1 and 5),
  photo_path   text unique,                                                  -- archivo del bucket review-photos
  consent_at   timestamptz not null,                                         -- cuándo dio permiso para publicarla
  submitted_at timestamptz not null default now()
);

comment on table public.reviews is 'Reseñas de clientes. Solo administradores; se crean con submit_review(). full_name no se publica nunca.';

create index reviews_submitted_idx on public.reviews (submitted_at desc);

alter table public.review_link enable row level security;
alter table public.reviews     enable row level security;

-- El panel cambia el enlace y el estado, y borra. Lo que escribió el cliente no se puede editar.
revoke all on public.review_link, public.reviews from anon, authenticated;
grant select on public.review_link to authenticated;
grant update (token) on public.review_link to authenticated;
grant select, delete on public.reviews to authenticated;
grant update (status) on public.reviews to authenticated;

create policy "review_link: solo admin"
  on public.review_link for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "reviews: solo admin"
  on public.reviews for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));


-- -----------------------------------------------------------------------------
-- Página del cliente. security definer: el cliente no tiene permisos sobre las tablas.
-- -----------------------------------------------------------------------------
-- ¿Es el enlace actual?
create or replace function public.is_review_link(p_token text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.review_link where token = p_token);
$$;

revoke execute on function public.is_review_link(text) from public;
grant execute on function public.is_review_link(text) to anon, authenticated;

-- Guarda una reseña por revisar. Devuelve:
--   ok     guardada
--   link   el enlace no existe o se ha cambiado
--   limit  ya han llegado 20 en las últimas 24 horas (freno contra el spam)
create or replace function public.submit_review(
  p_token       text,
  p_author_name text,
  p_full_name   text,
  p_body        text,
  p_rating      integer,
  p_photo_path  text,
  p_consent     boolean
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_review_link(p_token) then
    return 'link';
  end if;

  if p_consent is not true then
    raise exception 'Falta el permiso para publicar la reseña';
  end if;

  if (select count(*) from public.reviews where submitted_at > now() - interval '24 hours') >= 20 then
    return 'limit';
  end if;

  if p_photo_path is not null and not exists (
    select 1 from storage.objects where bucket_id = 'review-photos' and name = p_photo_path
  ) then
    raise exception 'La foto no existe';
  end if;

  insert into public.reviews (author_name, full_name, body, rating, photo_path, consent_at)
  values (trim(p_author_name), trim(p_full_name), trim(p_body), p_rating, p_photo_path, now());

  return 'ok';
end;
$$;

revoke execute on function public.submit_review(text, text, text, text, integer, text, boolean) from public;
grant execute on function public.submit_review(text, text, text, text, integer, text, boolean) to anon, authenticated;


-- -----------------------------------------------------------------------------
-- Fotos de las reseñas: bucket PRIVADO (una foto sin revisar no puede tener dirección pública).
-- El panel las enseña con enlaces firmados que caducan. 2 MB: la página las reduce antes de subirlas.
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', false, 2 * 1024 * 1024, array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Ruta: <token>/<nombre>.webp. Solo con el enlace actual y como mucho 30 fotos cada 24 horas.
create or replace function public.can_upload_review_photo(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_path ~ '^[0-9a-f]{16}/[A-Za-z0-9-]+\.(webp|jpg)$'
     and public.is_review_link(split_part(p_path, '/', 1))
     and (
       select count(*) from storage.objects
        where bucket_id = 'review-photos' and created_at > now() - interval '24 hours'
     ) < 30;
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
