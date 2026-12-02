import { WORDMARK } from '@/lib/brand';

// Logo de la marca en texto: «puntadasbcn» dibujado (no es texto con fuente; ver lib/brand.ts).
// Hereda el color del texto. Es decorativo: el enlace o el título que lo envuelve lleva el nombre accesible.
export default function Wordmark({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={WORDMARK.viewBox}
      className={`block w-auto ${className}`}
      fill="currentColor"
    >
      <path d={WORDMARK.d} />
    </svg>
  );
}
