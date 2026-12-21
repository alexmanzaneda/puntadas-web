'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import FlexCarousel, { type FlexCarouselItem } from '@/components/home/FlexCarousel';

export interface HeroSlide {
  id: string;
  name: string;
  image: string;
}

interface HeroCarouselProps {
  slides: HeroSlide[];
}

// Piedra (#F2EFE9) en 0–1: el carrusel multiplica cada foto por este color, como `.blend`
const STONE: [number, number, number] = [242 / 255, 239 / 255, 233 / 255];

// El carrusel pinta en WebGL y no pasa por next/image: le damos la versión ya optimizada
// por Next (webp/avif a 1080 px) en vez del original, que pesa bastante más.
const optimized = (src: string) => `/_next/image?url=${encodeURIComponent(src)}&w=1080&q=75`;

// Ajustes de la lente según el ancho. En pantallas estrechas la lente (que se mide sobre el ancho)
// se metería en la pieza del centro y la ondularía: allí va recta (sin inclinar), más ancha y muy alta,
// para que la curva quede solo en los bordes, y la pieza es más pequeña para que asomen las de los lados.
// La pieza ocupa el 84 % del alto del carrusel: poco aire arriba y abajo, así el titular y el nombre quedan cerca.
const LENS = {
  narrow: { cardHeight: 0.84, tilt: 0, lensWidth: 1.12, lensHeight: 2.2 },
  wide: { cardHeight: 0.74, tilt: 62, lensWidth: 0.74, lensHeight: 1.18 },
};

// Mismo punto de corte que `split:` en tailwind.config: tablet en horizontal y desde 1280 px
const SPLIT = '(min-width: 768px) and (orientation: landscape), (min-width: 1280px)';

function useIsWide() {
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const query = window.matchMedia(SPLIT);
    const update = () => setWide(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return wide;
}

// Fila deslizable de piezas en la portada. Arrastrar o deslizar pasa de pieza; tocar la del
// centro abre su ficha y tocar una de los lados la trae al centro.
// Sin WebGL2 (o sin JavaScript), una fila normal de fotos que se desliza con el dedo.
export default function HeroCarousel({ slides }: HeroCarouselProps) {
  const router = useRouter();
  const [active, setActive] = useState(0);
  const [unsupported, setUnsupported] = useState(false);
  // El nombre espera a la entrada del carrusel y aparece con la pieza del centro, no antes
  const [introStarted, setIntroStarted] = useState(false);
  // Solo la primera vez lleva retraso (lo que tarda la pieza en subir); al cambiar de pieza, al momento
  const firstReveal = useRef(true);
  const lens = useIsWide() ? LENS.wide : LENS.narrow;

  const items = useMemo<FlexCarouselItem[]>(
    () => slides.map((slide) => ({ src: optimized(slide.image), alt: slide.name, title: slide.name })),
    [slides]
  );

  if (slides.length === 0) return null;
  const current = slides[active] ?? slides[0];

  if (unsupported) return <StaticStrip slides={slides} />;

  return (
    <div className="mt-6 md:mt-10 split:mt-8">
      <div className="h-[min(76vw,44svh)] md:h-[min(62vw,42svh)] split:h-[calc(100svh-var(--header)-11rem)] split:min-h-[24rem]">
        <FlexCarousel
          items={items}
          tint={STONE}
          label="Piezas del taller"
          {...lens}
          gap={16}
          fit="square"
          captions={false}
          captureWheel={false}
          focusOnClick={false}
          dispersion={0.12}
          bend={0.24}
          onChange={(index) => {
            if (index !== active) firstReveal.current = false;
            setActive(index);
          }}
          onSelect={(index) => router.push(`/product/${slides[index].id}`)}
          onUnsupported={() => setUnsupported(true)}
          onIntroStart={() => setIntroStarted(true)}
        />
      </div>

      {/* Nombre de la pieza del centro, enlazado a su ficha */}
      {/* Antes de la entrada, invisible (pero en la página, para el enlace). La primera vez sube con la pieza:
          empieza cuando ella ya se ve (~0,4 s) y termina cuando se asienta (~1,2 s) */}
      <p className={`mt-1 px-gutter text-center font-display text-lead split:mt-2 ${introStarted ? '' : 'opacity-0'}`}>
        <Link
          key={current.id}
          href={`/product/${current.id}`}
          className={`link-line inline-block ${introStarted ? 'info-enter' : ''}`}
          style={
            firstReveal.current
              ? ({ '--delay': '400ms', animationDuration: '800ms' } as React.CSSProperties)
              : undefined
          }
        >
          {current.name}
        </Link>
      </p>

      {/* Enlaces reales a todas las piezas, para buscadores y lectores de pantalla */}
      <ul className="sr-only">
        {slides.map((slide) => (
          <li key={slide.id}>
            <Link href={`/product/${slide.id}`}>{slide.name}</Link>
          </li>
        ))}
      </ul>

      <noscript>
        <StaticStrip slides={slides} />
      </noscript>
    </div>
  );
}

// Alternativa sin WebGL: fila con desplazamiento nativo y paneles cuadrados de piedra
function StaticStrip({ slides }: HeroCarouselProps) {
  return (
    <ul className="mt-10 no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-gutter md:mt-12 split:mt-8">
      {slides.map((slide, i) => (
        <li key={slide.id} className="w-[72vw] shrink-0 snap-center md:w-[40vw] split:w-[26vw]">
          <Link href={`/product/${slide.id}`} className="product-card flex flex-col">
            <div className="relative aspect-square overflow-hidden">
              <div className="product-card-img blend absolute inset-0">
                <Image
                  src={slide.image}
                  alt={slide.name}
                  fill
                  priority={i === 0}
                  sizes="(min-width: 1280px) 26vw, (min-width: 768px) 40vw, 72vw"
                  className="object-cover"
                />
              </div>
            </div>
            <span className="px-4 pb-5 pt-3 font-display text-lead">{slide.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
