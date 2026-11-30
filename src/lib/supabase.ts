import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Cliente de Supabase para LEER desde el servidor con la clave pública (publishable).
// Es seguro: las políticas RLS solo dejan leer lo visible y el precio (product_private) no es accesible.
// Nunca usar aquí la clave secret / service_role.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Tiempo máximo que la web tarda en enseñar un cambio de la base de datos (segundos).
// Debe coincidir con `revalidate` de src/app/layout.tsx y src/app/sitemap.ts.
export const CATALOG_REVALIDATE = 3600;
// Etiqueta de caché: el panel podrá llamar a revalidateTag('catalog') para publicar al momento
export const CATALOG_TAG = 'catalog';

function assertEnv(): { url: string; key: string } {
  if (!url || !key) {
    throw new Error(
      'Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (en .env.local o en Vercel).'
    );
  }
  return { url, key };
}

function create(fetchOptions: RequestInit & { next?: { revalidate?: number; tags?: string[] } }): SupabaseClient {
  const env = assertEnv();
  return createClient(env.url, env.key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, ...fetchOptions }) },
  });
}

let catalogClient: SupabaseClient | null = null;

// Para el catálogo: las respuestas se guardan en la caché de Next y se renuevan cada CATALOG_REVALIDATE
export function getCatalogClient(): SupabaseClient {
  catalogClient ??= create({ next: { revalidate: CATALOG_REVALIDATE, tags: [CATALOG_TAG] } });
  return catalogClient;
}

// Sin caché: para consultas que deben llegar siempre a la base de datos (keepalive)
export function getUncachedClient(): SupabaseClient {
  return create({ cache: 'no-store' });
}
