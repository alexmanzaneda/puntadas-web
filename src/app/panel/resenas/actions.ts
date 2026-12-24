'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/panel';
import { REVIEW_PHOTOS_BUCKET } from '@/lib/reviews';

const RETRY = 'No se ha podido guardar. Inténtalo otra vez en un momento.';

type Result = { ok: true } | { ok: false; error: string };

// Crea el enlace de un solo uso para un cliente
export async function createInvite(input: {
  customer: string;
  productId: string | null;
}): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const { supabase } = await requireAdmin();
  const customer = input.customer?.trim() ?? '';
  if (!customer) return { ok: false, error: 'Escribe para quién es.' };
  if (customer.length > 80) return { ok: false, error: 'El nombre es demasiado largo (máximo 80 letras).' };

  const token = randomBytes(12).toString('hex'); // imposible de adivinar
  const { error } = await supabase
    .from('reviews')
    .insert({ token, customer_label: customer, product_id: input.productId || null });
  if (error) {
    console.error('Crear enlace de reseña:', error);
    return { ok: false, error: RETRY };
  }
  revalidatePath('/panel/resenas');
  return { ok: true, token };
}

// Aprobar, rechazar o devolver a «Por revisar». Los enlaces sin contestar no cambian de estado
export async function setReviewStatus(id: string, status: 'pending' | 'approved' | 'rejected'): Promise<Result> {
  const { supabase } = await requireAdmin();
  if (!['pending', 'approved', 'rejected'].includes(status)) return { ok: false, error: RETRY };

  const { data, error } = await supabase
    .from('reviews')
    .update({ status })
    .eq('id', id)
    .neq('status', 'invited')
    .select('id');
  if (error || !data?.length) {
    console.error('Cambiar estado de reseña:', error ?? 'no existe');
    return { ok: false, error: RETRY };
  }
  revalidatePath('/panel', 'layout');
  return { ok: true };
}

// Borra la reseña y sus fotos. También sirve para anular un enlace sin contestar
export async function deleteReview(id: string): Promise<Result> {
  const { supabase } = await requireAdmin();
  const { data: review, error: readError } = await supabase
    .from('reviews')
    .select('token')
    .eq('id', id)
    .maybeSingle<{ token: string }>();
  if (readError || !review) return { ok: false, error: RETRY };

  // Primero las fotos: si fallan, la reseña sigue en el panel y se puede volver a intentar
  const bucket = supabase.storage.from(REVIEW_PHOTOS_BUCKET);
  const { data: files, error: listError } = await bucket.list(review.token);
  const paths = (files ?? []).map((file) => `${review.token}/${file.name}`);
  const { error: removeError } = paths.length > 0 ? await bucket.remove(paths) : { error: null };
  if (listError || removeError) {
    console.error('Borrar fotos de reseña:', listError ?? removeError);
    return { ok: false, error: 'No se ha podido borrar. Inténtalo otra vez en un momento.' };
  }

  const { error } = await supabase.from('reviews').delete().eq('id', id);
  if (error) {
    console.error('Borrar reseña:', error);
    return { ok: false, error: 'No se ha podido borrar. Inténtalo otra vez en un momento.' };
  }
  revalidatePath('/panel', 'layout');
  return { ok: true };
}
