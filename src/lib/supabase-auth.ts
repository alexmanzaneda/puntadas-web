import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// Cliente de Supabase CON la sesión de quien usa el panel (cookies).
// Todo lo que hace pasa por las políticas RLS: solo un admin puede escribir.
// Solo para el panel (servidor). El catálogo público usa src/lib/supabase.ts.
export async function createAuthClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          // En componentes de servidor no se pueden escribir cookies; el middleware ya renueva la sesión
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {}
        },
      },
    }
  );
}
