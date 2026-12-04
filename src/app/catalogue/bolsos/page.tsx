import type { Metadata } from 'next';
import CategoryPage from '@/components/shop/CategoryPage';
import { getCategoryRoute } from '@/lib/categories';

// La descripción no se muestra en la página: sirve para buscadores y para la vista previa al compartir
export const metadata: Metadata = {
  alternates: { canonical: getCategoryRoute('Bolso') },
  title: 'Bolsos | Puntadas',
  description:
    'Totes de vichy, pana y rayas, ganchillo de hilo fino y denim reciclado. Cada uno cosido a mano y casi todos por encargo.',
};

export default function BolsosPage() {
  return (
    <CategoryPage
      category="Bolso"
      title="Bolsos"
    />
  );
}
