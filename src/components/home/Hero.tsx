import HeroSpiral from '@/components/home/HeroSpiral';
import type { PublicProduct } from '@/types';

interface HeroProps {
  // Piezas de la espiral: primero las destacadas (ver getHeroProducts en src/lib/catalog.ts)
  products: PublicProduct[];
}

// Primera pantalla. En móvil y tablet en vertical, el titular y debajo la espiral de piezas.
// En pantallas anchas, el hero ocupa la pantalla bajo la cabecera: el titular en la esquina de arriba
// a la izquierda (a `text-head`, nunca más grande que el logo de la cabecera) y la espiral por detrás,
// subiendo hacia la esquina opuesta (ver HeroSpiral).
export default function Hero({ products }: HeroProps) {
  const slides = products.map((p) => ({ id: p.id, name: p.name, image: p.images[0] }));

  return (
    <section
      aria-labelledby="hero-title"
      className="pt-10 md:pt-14 split:relative split:h-[calc(100svh-var(--header))] split:min-h-[34rem] split:pt-10"
    >
      {/* Por encima de la espiral pero sin tapar los clics a las piezas que pasen cerca */}
      <h1
        id="hero-title"
        className="text-balance px-gutter text-head split:pointer-events-none split:relative split:z-10 split:max-w-[13em]"
        data-reveal
      >
        Bolsos y accesorios cosidos a mano en Barcelona
      </h1>

      <HeroSpiral slides={slides} />
    </section>
  );
}
