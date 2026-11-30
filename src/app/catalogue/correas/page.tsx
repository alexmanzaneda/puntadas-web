import type { Metadata } from 'next';
import CategoryPage from '@/components/shop/CategoryPage';

// La descripción no se muestra en la página: sirve para buscadores y para la vista previa al compartir
export const metadata: Metadata = {
  title: 'Correas | Puntadas',
  description:
    'Correas para el móvil, lanyards, llaveros y chupeteros, fruncidos o lisos, en las telas del taller.',
};

export default function CorreasPage() {
  return (
    <CategoryPage
      category="Correa"
      title="Correas"
      banner={{
        src: '/images/correa/colgador-correas.webp',
        alt: 'Decenas de correas y lanyards de Puntadas colgadas en fila, en vichy, flores y volantes',
        width: 1600,
        height: 519,
      }}
    />
  );
}
