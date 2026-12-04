import type { Metadata } from 'next';
import CategoryPage from '@/components/shop/CategoryPage';
import { getCategoryRoute } from '@/lib/categories';

// La descripción no se muestra en la página: sirve para buscadores y para la vista previa al compartir
export const metadata: Metadata = {
  alternates: { canonical: getCategoryRoute('Correa') },
  title: 'Correas | Puntadas',
  description:
    'Correas para el móvil, lanyards, llaveros y chupeteros, fruncidos o lisos, en las telas del taller.',
};

export default function CorreasPage() {
  return (
    <CategoryPage
      category="Correa"
      title="Correas"
    />
  );
}
