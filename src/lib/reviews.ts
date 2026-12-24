// Reseñas de clientes: lo que comparten la página del cliente (/opinion/<token>) y el panel.
// Se usa en servidor y en el navegador.
export const REVIEW_PHOTOS_BUCKET = 'review-photos'; // privado: el panel lo lee con enlaces firmados
export const REVIEW_MAX_LENGTH = 600; // igual que el check de la tabla reviews
export const REVIEW_NAME_MAX_LENGTH = 40;
export const REVIEW_TOKEN = /^[0-9a-f]{24}$/;

export type ReviewStatus = 'invited' | 'pending' | 'approved' | 'rejected';

export interface PanelReview {
  id: string;
  token: string;
  customer_label: string;
  status: ReviewStatus;
  author_name: string | null;
  body: string | null;
  rating: number | null;
  photo_path: string | null;
  submitted_at: string | null;
  created_at: string;
  products: { name: string } | null;
}

export function capitalizeName(name: string): string {
  const clean = name.trim().replace(/\s+/g, ' ');
  return `${clean.charAt(0).toLocaleUpperCase('es')}${clean.slice(1)}`;
}

// Nombre como se publica: «marta», «g» → «Marta G.»
export function publicName(name: string, initial: string): string {
  return `${capitalizeName(name)} ${initial.trim().toLocaleUpperCase('es')}.`;
}
