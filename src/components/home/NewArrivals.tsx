import ProductCard from '@/components/shop/ProductCard';
import type { PublicProduct } from '@/types';

interface NewArrivalsProps {
  // Las novedades que no están en la portada
  products: PublicProduct[];
}

// Columnas en tablet y escritorio según cuántas piezas haya: siempre una sola fila de fichas iguales
const COLUMNS: Record<number, string> = {
  1: 'md:grid-cols-2',
  2: 'md:grid-cols-2',
  3: 'md:grid-cols-3',
  4: 'md:grid-cols-4',
};

// Novedades: el resto de piezas destacadas, todas del mismo tamaño y en fila
export default function NewArrivals({ products }: NewArrivalsProps) {
  const shown = products.slice(0, 4);
  if (shown.length === 0) return null;

  return (
    <section className="pt-section" aria-labelledby="novedades-title">
      <h2 id="novedades-title" className="px-gutter text-head" data-reveal>
        Novedades
      </h2>

      <ul className={`mt-10 grid grid-cols-2 gap-5 px-gutter md:mt-16 ${COLUMNS[shown.length]}`}>
        {shown.map((product, i) => (
          <li key={product.id} data-reveal style={{ '--delay': `${i * 80}ms` } as React.CSSProperties}>
            <ProductCard product={product} sizes="(min-width: 768px) 25vw, 50vw" />
          </li>
        ))}
      </ul>
    </section>
  );
}
