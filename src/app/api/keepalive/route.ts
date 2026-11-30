import { getUncachedClient } from '@/lib/supabase';

// Consulta mínima diaria para que Supabase (plan gratuito) no pause el proyecto por inactividad.
// La llama el cron de Vercel (vercel.json). Vercel envía "Authorization: Bearer <CRON_SECRET>"
// si la variable CRON_SECRET está definida en el proyecto.
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('No autorizado', { status: 401 });
  }

  const { error } = await getUncachedClient().from('categories').select('name').limit(1);
  if (error) {
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
  return Response.json({ ok: true });
}
