import type { Metadata } from 'next';
import CategoryPage from '@/components/shop/CategoryPage';
import { getCategoryRoute } from '@/lib/categories';

// La descripción no se muestra en la página: sirve para buscadores y para la vista previa al compartir
export const metadata: Metadata = {
  alternates: { canonical: getCategoryRoute('Accesorio') },
  title: 'Accesorios | Puntadas',
  description:
    'Fundas para portátil y tablet, monederos, collares de tela, coleteros y hasta un collar para tu perro.',
};

export default function AccesoriosPage() {
  return (
    <CategoryPage
      category="Accesorio"
      title="Accesorios"
    />
  );
}
