'use server';

import { getUncachedClient } from '@/lib/supabase';
import { capitalizeName, publicName, REVIEW_MAX_LENGTH, REVIEW_NAME_MAX_LENGTH, REVIEW_TOKEN } from '@/lib/reviews';

export interface SubmitReviewInput {
  token: string;
  name: string;
  surname: string;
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
  const surname = String(input.surname ?? '').trim();
  const body = String(input.body ?? '').trim();
  const valid =
    REVIEW_TOKEN.test(input.token) &&
    name.length > 0 &&
    name.length <= REVIEW_NAME_MAX_LENGTH &&
    /\p{L}/u.test(surname) &&
    surname.length <= REVIEW_NAME_MAX_LENGTH &&
    body.length > 0 &&
    body.length <= REVIEW_MAX_LENGTH &&
    Number.isInteger(input.rating) &&
    input.rating >= 1 &&
    input.rating <= 5 &&
    input.consent === true;
  if (!valid) return { ok: false, error: 'Falta algún dato. Revisa el formulario y vuelve a enviarlo.' };

  const { data, error } = await getUncachedClient().rpc('submit_review', {
    p_token: input.token,
    p_author_name: publicName(name, surname),
    p_full_name: `${capitalizeName(name)} ${capitalizeName(surname)}`,
    p_body: body,
    p_rating: input.rating,
    p_photo_path: input.photoPath,
    p_consent: true,
  });

  if (error) {
    console.error('submit_review:', error);
    return { ok: false, error: 'No se ha podido enviar. Espera un momento y vuelve a pulsar «Enviar reseña».' };
  }
  if (data === 'ok') return { ok: true };
  return {
    ok: false,
    error:
      data === 'limit'
        ? 'Hoy nos han llegado muchas reseñas. Vuelve a probar mañana con el mismo enlace.'
        : 'Este enlace ya no funciona. Escríbenos por WhatsApp y te mandamos el nuevo.',
  };
}
