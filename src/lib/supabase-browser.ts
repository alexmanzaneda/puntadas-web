import { createBrowserClient } from '@supabase/ssr';

// Cliente de Supabase en el navegador (panel): entrar con el código y subir fotos al bucket.
// Guarda la sesión en cookies, así el servidor también la ve.
export function createBrowserSupabase() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );
}
