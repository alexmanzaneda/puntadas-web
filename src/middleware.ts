import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// Solo para /panel: renueva la sesión de Supabase y manda a "entrar" a quien no la tiene.
// La comprobación de que es administradora se hace en cada página (requireAdmin) y en la base de datos (RLS).
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isLoginPage = request.nextUrl.pathname.startsWith('/panel/entrar');

  if (!user && !isLoginPage) {
    return redirectKeepingCookies(request, response, '/panel/entrar');
  }
  if (user && isLoginPage) {
    return redirectKeepingCookies(request, response, '/panel');
  }
  return response;
}

// Al redirigir se conservan las cookies de sesión recién renovadas
function redirectKeepingCookies(request: NextRequest, from: NextResponse, path: string) {
  const url = request.nextUrl.clone();
  url.pathname = path;
  url.search = '';
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  matcher: ['/panel', '/panel/:path*'],
};
