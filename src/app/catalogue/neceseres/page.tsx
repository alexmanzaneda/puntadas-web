import type { Metadata } from 'next';
import CategoryPage from '@/components/shop/CategoryPage';
import { getCategoryRoute } from '@/lib/categories';

// La descripción no se muestra en la página: sirve para buscadores y para la vista previa al compartir
export const metadata: Metadata = {
  alternates: { canonical: getCategoryRoute('Neceser') },
  title: 'Neceseres | Puntadas',
  description:
    'Forrados por dentro, en toile, ikat, flores o vichy. Para el maquillaje, el viaje o el día a día.',
};

export default function NeceseresPage() {
  return (
    <CategoryPage
      category="Neceser"
      title="Neceseres"
    />
  );
}
