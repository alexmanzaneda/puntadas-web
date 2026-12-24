'use server';

import { getUncachedClient } from '@/lib/supabase';
import { publicName, REVIEW_MAX_LENGTH, REVIEW_NAME_MAX_LENGTH, REVIEW_TOKEN } from '@/lib/reviews';

export interface SubmitReviewInput {
  token: string;
  name: string;
  initial: string;
  body: string;
  rating: number;
  photoPath: string | null;
  consent: boolean;
}

export type SubmitReviewResult = { ok: true } | { ok: false; error: string };

// Guarda la reseña como pendiente de revisar. El formulario ya avisa campo a campo; aquí se vuelve a
// comprobar por si alguien llama a la acción a mano (y la base de datos lo comprueba otra vez).
export async function submitReview(input: SubmitReviewInput): Promise<SubmitReviewResult> {
  const name = String(input.name ?? '').trim();
  const initial = String(input.initial ?? '').trim();
  const body = String(input.body ?? '').trim();
  const valid =
    REVIEW_TOKEN.test(input.token) &&
    name.length > 0 &&
    name.length <= REVIEW_NAME_MAX_LENGTH &&
    /^\p{L}$/u.test(initial) &&
    body.length > 0 &&
    body.length <= REVIEW_MAX_LENGTH &&
    Number.isInteger(input.rating) &&
    input.rating >= 1 &&
    input.rating <= 5 &&
    input.consent === true;
  if (!valid) return { ok: false, error: 'Falta algún dato. Revisa el formulario y vuelve a enviarlo.' };

  const { data, error } = await getUncachedClient().rpc('submit_review', {
    p_token: input.token,
    p_author_name: publicName(name, initial),
    p_body: body,
    p_rating: input.rating,
    p_photo_path: input.photoPath,
    p_consent: true,
  });

  if (error) {
    console.error('submit_review:', error);
    return { ok: false, error: 'No se ha podido enviar. Espera un momento y vuelve a pulsar «Enviar reseña».' };
  }
  if (!data) return { ok: false, error: 'Este enlace ya se ha usado para enviar una reseña.' };
  return { ok: true };
}
