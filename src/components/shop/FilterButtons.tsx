'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import type { ProductType } from '@/types';

// En móvil, si los filtros no caben en una línea, se desvanecen por el lado donde quedan más opciones.
// El desvanecido termina en la línea del margen (--gutter): dentro del margen no asoma ninguna letra,
// igual que con el resto de la página.
const FADE_WIDTH = 40; // px

interface FilterButtonsProps {
  filters: ProductType[];
  selectedFilter: ProductType | null;
  onFilterChange: (filter: ProductType | null) => void;
}

// Filtros como pestañas de texto: mayúsculas pequeñas con el subrayado fino en la activa
export default function FilterButtons({ filters, selectedFilter, onFilterChange }: FilterButtonsProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const scroll = useScrollOverflow(scrollerRef);

  if (filters.length === 0) return null;

  const options: { value: ProductType | null; label: string }[] = [
    { value: null, label: 'Todo' },
    ...filters.map((filter) => ({ value: filter, label: filter })),
  ];

  // Desvanecido solo en el lado por el que queda contenido (a la izquierda, tras deslizar)
  let mask: string | undefined;
  if (scroll.overflowing) {
    const left = scroll.atStart
      ? 'black 0'
      : `transparent 0, transparent var(--gutter), black calc(var(--gutter) + ${FADE_WIDTH}px)`;
    const right = scroll.atEnd
      ? 'black 100%'
      : `black calc(100% - var(--gutter) - ${FADE_WIDTH}px), transparent calc(100% - var(--gutter)), transparent 100%`;
    mask = `linear-gradient(to right, ${left}, ${right})`;
  }

  return (
    <div>
      <div
        ref={scrollerRef}
        role="group"
        aria-label="Filtrar por tipo"
        className="no-scrollbar -mx-gutter overflow-x-auto overflow-y-hidden px-gutter md:mx-0 md:overflow-visible md:px-0"
        style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
      >
        <ul className="flex w-max gap-x-7 whitespace-nowrap md:w-auto md:flex-wrap md:gap-y-3">
          {options.map((option) => {
            const isActive = selectedFilter === option.value;
            return (
              <li key={option.label}>
                <button
                  type="button"
                  onClick={() => onFilterChange(option.value)}
                  aria-pressed={isActive}
                  className={`link-line py-2 text-small transition-colors duration-300 ${isActive ? 'text-ink' : 'text-muted hover:text-ink'}`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {option.label}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

// Estado del scroll horizontal de los filtros: si no caben y si estamos en un extremo
function useScrollOverflow(scrollerRef: RefObject<HTMLDivElement | null>) {
  const [state, setState] = useState({ overflowing: false, atStart: true, atEnd: false });

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const update = () => {
      const { scrollWidth, clientWidth, scrollLeft } = scroller;
      const overflow = scrollWidth - clientWidth;
      if (overflow <= 2) {
        setState((s) => (s.overflowing ? { overflowing: false, atStart: true, atEnd: false } : s));
        return;
      }
      const atStart = scrollLeft <= 2;
      const atEnd = scrollLeft >= overflow - 2;
      setState((s) =>
        s.overflowing && s.atStart === atStart && s.atEnd === atEnd ? s : { overflowing: true, atStart, atEnd }
      );
    };

    update();
    scroller.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    return () => {
      scroller.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [scrollerRef]);

  return state;
}
