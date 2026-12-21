import HeroCarousel from '@/components/home/HeroCarousel';
import type { PublicProduct } from '@/types';

interface HeroProps {
  // Piezas del carrusel: primero las destacadas (ver getHeroProducts en src/lib/catalog.ts)
  products: PublicProduct[];
}

// Primera pantalla: solo el titular y, debajo, una fila de piezas a todo el ancho que se desliza.
// En pantallas anchas el titular va más pequeño y en una sola línea, para dejarle el alto al carrusel.
export default function Hero({ products }: HeroProps) {
  const slides = products.map((p) => ({ id: p.id, name: p.name, image: p.images[0] }));

  return (
    <section aria-labelledby="hero-title" className="pt-10 md:pt-14 split:pt-8">
      <h1
        id="hero-title"
        className="text-balance px-gutter text-head split:whitespace-nowrap split:text-[clamp(1.75rem,1.1rem+1vw,2.25rem)]"
        data-reveal
      >
        Bolsos y accesorios cosidos a mano en Barcelona
      </h1>

      <HeroCarousel slides={slides} />
    </section>
  );
}
