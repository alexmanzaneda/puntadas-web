'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/panel';
import { REVIEW_PHOTOS_BUCKET } from '@/lib/reviews';

const RETRY = 'No se ha podido guardar. Inténtalo otra vez en un momento.';
const RETRY_DELETE = 'No se ha podido borrar. Inténtalo otra vez en un momento.';

type Result = { ok: true } | { ok: false; error: string };

// Enlace nuevo para todos: el anterior deja de funcionar al momento
export async function changeReviewLink(): Promise<Result> {
  const { supabase } = await requireAdmin();
  const { data: link } = await supabase.from('review_link').select('token').maybeSingle<{ token: string }>();

  const token = randomBytes(8).toString('hex'); // imposible de adivinar
  const { data, error } = await supabase.from('review_link').update({ token }).eq('id', true).select('id');
  if (error || !data?.length) {
    console.error('Cambiar el enlace de reseñas:', error ?? 'no existe');
    return { ok: false, error: RETRY };
  }

  // Limpieza: fotos subidas con el enlace anterior que no son de ninguna reseña (spam o envíos a medias)
  if (link) {
    const bucket = supabase.storage.from(REVIEW_PHOTOS_BUCKET);
    const [{ data: files }, { data: used, error: usedError }] = await Promise.all([
      bucket.list(link.token, { limit: 1000 }),
      supabase.from('reviews').select('photo_path').not('photo_path', 'is', null),
    ]);
    const keep = new Set((used ?? []).map((review) => review.photo_path as string));
    const orphans = (files ?? []).map((file) => `${link.token}/${file.name}`).filter((path) => !keep.has(path));
    // Si no se sabe qué fotos se usan, no se borra ninguna
    if (!usedError && orphans.length > 0) {
      const { error: removeError } = await bucket.remove(orphans);
      if (removeError) console.error('Borrar fotos sueltas de reseñas:', removeError);
    }
  }

  revalidatePath('/panel/resenas');
  return { ok: true };
}

// Aprobar, rechazar o devolver a «Por revisar»
export async function setReviewStatus(id: string, status: 'pending' | 'approved' | 'rejected'): Promise<Result> {
  const { supabase } = await requireAdmin();
  if (!['pending', 'approved', 'rejected'].includes(status)) return { ok: false, error: RETRY };

  const { data, error } = await supabase.from('reviews').update({ status }).eq('id', id).select('id');
  if (error || !data?.length) {
    console.error('Cambiar estado de reseña:', error ?? 'no existe');
    return { ok: false, error: RETRY };
  }
  revalidatePath('/panel', 'layout');
  return { ok: true };
}

// Borra la reseña y su foto
export async function deleteReview(id: string): Promise<Result> {
  const { supabase } = await requireAdmin();
  const { data: review, error: readError } = await supabase
    .from('reviews')
    .select('photo_path')
    .eq('id', id)
    .maybeSingle<{ photo_path: string | null }>();
  if (readError || !review) return { ok: false, error: RETRY_DELETE };

  // Primero la foto: si falla, la reseña sigue en el panel y se puede volver a intentar
  if (review.photo_path) {
    const { error } = await supabase.storage.from(REVIEW_PHOTOS_BUCKET).remove([review.photo_path]);
    if (error) {
      console.error('Borrar foto de reseña:', error);
      return { ok: false, error: RETRY_DELETE };
    }
  }

  const { error } = await supabase.from('reviews').delete().eq('id', id);
  if (error) {
    console.error('Borrar reseña:', error);
    return { ok: false, error: RETRY_DELETE };
  }
  revalidatePath('/panel', 'layout');
  return { ok: true };
}
