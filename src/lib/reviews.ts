// Reseñas de clientes: lo que comparten la página del cliente (/opinion/<token>) y el panel.
// Se usa en servidor y en el navegador.
export const REVIEW_PHOTOS_BUCKET = 'review-photos'; // privado: el panel lo lee con enlaces firmados
export const REVIEW_MAX_LENGTH = 600; // igual que el check de la tabla reviews
export const REVIEW_NAME_MAX_LENGTH = 40;
export const REVIEW_TOKEN = /^[0-9a-f]{16}$/;

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface PanelReview {
  id: string;
  status: ReviewStatus;
  author_name: string;
  full_name: string; // solo para el panel, no se publica
  body: string;
  rating: number;
  photo_path: string | null;
  submitted_at: string;
}

// Sin espacios de más y con la primera letra en mayúscula
export function capitalizeName(name: string): string {
  const clean = name.trim().replace(/\s+/g, ' ');
  return `${clean.charAt(0).toLocaleUpperCase('es')}${clean.slice(1)}`;
}

// Nombre como se publica: «marta», «garcía» → «Marta G.»
export function publicName(name: string, surname: string): string {
  const initial = surname.match(/\p{L}/u)?.[0] ?? '';
  return `${capitalizeName(name)} ${initial.toLocaleUpperCase('es')}.`;
}
