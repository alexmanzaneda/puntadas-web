'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import InfiniteSpiral, {
  type InfiniteSpiralItem,
  type InfiniteSpiralProps,
} from '@/components/home/InfiniteSpiral';

export interface HeroSlide {
  id: string;
  name: string;
  image: string;
}

interface HeroSpiralProps {
  slides: HeroSlide[];
}

// Ajustes según el ancho. En móvil, una espiral estrecha y alta (7 piezas por vuelta); en tablet en
// vertical, la misma con piezas más grandes. En pantallas anchas, achatada: todas las piezas en una
// sola vuelta, como un anillo ancho que sube de abajo a la izquierda hacia arriba a la derecha y deja
// libre la esquina de arriba a la izquierda para el titular (ver Hero.tsx). La pieza de delante, más
// grande que sus vecinas, para que una mande. El desenfoque, solo en las piezas de detrás.
type SpiralSettings = Partial<InfiniteSpiralProps> & { cardsPerTurn: number };
const SPIRAL: Record<'narrow' | 'medium' | 'wide', SpiralSettings> = {
  narrow: { radius: 170, cardWidth: 100, cardHeight: 100, verticalSpacing: 52, edgeBlur: 3, cardsPerTurn: 7 },
  medium: { radius: 260, cardWidth: 150, cardHeight: 150, verticalSpacing: 72, edgeBlur: 3, cardsPerTurn: 7 },
  // cardsPerTurn 0 = una vuelta con todas las piezas. Tamaño y separación de las piezas: según el alto
  // de la ventana (ver wideCard). El radio llega al 40 % del ancho (576 px en 1440)
  wide: {
    radius: 640,
    radiusRatio: 0.4,
    cardWidth: 160,
    cardHeight: 160,
    verticalSpacing: 70,
    edgeBlur: 3,
    cardsPerTurn: 0,
    centerScale: 1.45,
    flip: true,
    // Con la espiral invertida, `down` hace que las piezas suban
    direction: 'down',
  },
};
type SpiralSize = keyof typeof SPIRAL;

// `wide` es el mismo punto de corte que `split:` en tailwind.config (tablet en horizontal y desde 1280 px)
const WIDE = '(min-width: 768px) and (orientation: landscape), (min-width: 1280px)';
const MEDIUM = '(min-width: 768px)';

// En ancho, las piezas miden el 17 % del alto de la ventana (entre 120 y 170 px): en una pantalla
// baja, como una tablet en horizontal, a 160 px se comerían el anillo
const wideCard = (viewportHeight: number) => {
  const card = Math.round(Math.min(Math.max(viewportHeight * 0.17, 120), 170));
  return { cardWidth: card, cardHeight: card, verticalSpacing: Math.round(card * 0.44) };
};

// null hasta saber el ancho: así la espiral no se pinta primero con los ajustes equivocados
function useSpiralSize() {
  const [size, setSize] = useState<SpiralSize | null>(null);
  const [viewportHeight, setViewportHeight] = useState(900);
  useEffect(() => {
    const wide = window.matchMedia(WIDE);
    const medium = window.matchMedia(MEDIUM);
    const update = () => {
      setSize(wide.matches ? 'wide' : medium.matches ? 'medium' : 'narrow');
      // Redondeado a 20 px: no recalcula la espiral por cada píxel al cambiar el tamaño de la ventana
      setViewportHeight(Math.round(window.innerHeight / 20) * 20);
    };
    update();
    wide.addEventListener('change', update);
    medium.addEventListener('change', update);
    window.addEventListener('resize', update);
    return () => {
      wide.removeEventListener('change', update);
      medium.removeEventListener('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);
  return { size, viewportHeight };
}

// Espiral de piezas en la portada: gira sola y con el scroll; con ratón se puede arrastrar.
// Tocar una pieza abre su ficha. Sin JavaScript, una fila normal de fotos que se desliza.
export default function HeroSpiral({ slides }: HeroSpiralProps) {
  const { size, viewportHeight } = useSpiralSize();
  const settings =
    size === 'wide' ? { ...SPIRAL.wide, ...wideCard(viewportHeight) } : SPIRAL[size ?? 'narrow'];
  const cardsPerTurn = settings.cardsPerTurn || slides.length;

  const items = useMemo<InfiniteSpiralItem[]>(
    () =>
      slides.map((slide) => ({
        id: slide.id,
        src: slide.image,
        alt: slide.name,
        href: `/product/${slide.id}`,
      })),
    [slides]
  );

  if (slides.length === 0) return null;

  return (
    // En pantallas anchas ocupa todo el hero, por detrás del titular
    <div className="mt-4 md:mt-6 split:absolute split:inset-0 split:mt-0">
      <div className="h-[min(600px,calc(100svh-var(--header)-10rem))] min-h-[22rem] md:h-[min(820px,calc(100svh-var(--header)-12rem))] split:h-full split:min-h-0">
        {size !== null && (
          <InfiniteSpiral
            items={items}
            label="Piezas del taller"
            animationMode="all"
            speed={0.25}
            perspective={1000}
            centerScale={1.2}
            direction="up"
            pauseOnHover
            {...settings}
            cardsPerTurn={cardsPerTurn}
          />
        )}
      </div>

      <noscript>
        <StaticStrip slides={slides} />
      </noscript>
    </div>
  );
}

// Alternativa sin JavaScript: fila con desplazamiento nativo y paneles cuadrados de piedra
function StaticStrip({ slides }: HeroSpiralProps) {
  return (
    <ul className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-gutter">
      {slides.map((slide) => (
        <li key={slide.id} className="w-[72vw] shrink-0 snap-center md:w-[40vw] split:w-[26vw]">
          <Link href={`/product/${slide.id}`} className="product-card flex flex-col">
            <div className="relative aspect-square overflow-hidden bg-stone">
              <div className="product-card-img blend absolute inset-0">
                <Image
                  src={slide.image}
                  alt={slide.name}
                  fill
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
