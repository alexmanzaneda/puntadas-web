'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { faSquare } from '@fortawesome/free-regular-svg-icons';
import { faTableCells, faTableCellsLarge } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import ProductCard from '@/components/shop/ProductCard';
import FilterButtons from '@/components/shop/FilterButtons';
import type { ProductType, PublicProduct } from '@/types';

interface CategoryProductsProps {
  title: string;
  products: PublicProduct[];
}

type GridSize = 'large' | 'small';

// Columnas según el tamaño elegido: «small» enseña más piezas, «large» las enseña más grandes
const GRID: Record<GridSize, { cols: string; sizes: string }> = {
  small: {
    cols: 'grid-cols-2 md:grid-cols-3 xl:grid-cols-4',
    sizes: '(min-width: 1280px) 310px, (min-width: 768px) 33vw, 50vw',
  },
  large: {
    cols: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
    sizes: '(min-width: 1280px) 420px, (min-width: 768px) 50vw, 100vw',
  },
};

// Al volver atrás (o adelante) desde una pieza no se repite la entrada de la rejilla.
// El botón de atrás dispara popstate y Next vuelve a montar la página dentro de su propio manejador:
// escuchamos en fase de captura para anotarlo antes, y además miramos el evento en curso.
let lastHistoryNavigation = 0;
if (typeof window !== 'undefined') {
  window.addEventListener(
    'popstate',
    () => {
      lastHistoryNavigation = Date.now();
    },
    { capture: true }
  );
}
const cameFromHistory = () =>
  typeof window !== 'undefined' &&
  (window.event?.type === 'popstate' || Date.now() - lastHistoryNavigation < 1500);

// Parte interactiva de la página de categoría: título, filtros por tipo, recuento, tamaño de la rejilla y piezas
export default function CategoryProducts({ title, products }: CategoryProductsProps) {
  const [selectedFilter, setSelectedFilter] = useState<ProductType | null>(null);
  const [gridSize, setGridSize] = useState<GridSize>('small');
  // Solo sin View Transitions: las fichas reaparecen en cascada (cambia la key de la lista para reiniciarla)
  const [cascadeKey, setCascadeKey] = useState(0);
  const [cascadeFrom, setCascadeFrom] = useState(0);
  // Entrada al llegar: cascada corta de las primeras fichas (CSS .grid-enter). En el servidor siempre true,
  // así coincide con la primera carga; en el cliente, false si se vuelve atrás desde una pieza.
  const [entering, setEntering] = useState(() => !cameFromHistory());
  const listRef = useRef<HTMLUListElement>(null);

  // La entrada solo vale para la llegada: después, las fichas nuevas (al filtrar) no deben volver a hacerla
  useEffect(() => {
    if (!entering) return;
    const timer = window.setTimeout(() => setEntering(false), 1000);
    return () => window.clearTimeout(timer);
  }, [entering]);

  const cardsIn = () => Array.from(listRef.current?.querySelectorAll<HTMLElement>('[data-product-id]') ?? []);
  const nameVisibleCards = () => {
    cardsIn().forEach((li) => {
      const r = li.getBoundingClientRect();
      const card = li.firstElementChild as HTMLElement | null;
      if (!card) return;
      if (r.bottom > 0 && r.top < window.innerHeight) {
        card.style.viewTransitionName = `card-${li.dataset.productId}`;
      } else {
        card.style.viewTransitionName = '';
      }
    });
  };
  const clearCardNames = () =>
    cardsIn().forEach((li) => {
      const card = li.firstElementChild as HTMLElement | null;
      if (card) card.style.viewTransitionName = '';
    });

  // Aplica un cambio de la rejilla con animación: las fichas visibles viajan a su nuevo sitio (View Transitions);
  // las que desaparecen se desvanecen y las nuevas aparecen. Sin soporte, cascada; con «reducir movimiento», al instante.
  // anchorFrom: índice desde el que cuenta la cascada de la alternativa (la primera ficha visible).
  const animateChange = (update: () => void, anchorFrom = 0) => {
    const apply = () => {
      flushSync(() => setEntering(false));
      update();
    };

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      apply();
    } else if ('startViewTransition' in document) {
      // Solo viajan las fichas que se ven antes o después del cambio: fotografiar las de fuera de pantalla
      // retrasa el inicio de la animación casi un segundo. Las demás cambian al instante (no se ven).
      nameVisibleCards();
      const transition = document.startViewTransition(() => {
        apply();
        nameVisibleCards();
      });
      transition.finished.finally(clearCardNames);
    } else {
      apply();
      setCascadeFrom(anchorFrom);
      setCascadeKey((k) => k + 1);
    }
  };

  // Cambio de tamaño. Se fija la primera pieza visible para que siga en pantalla tras el cambio
  // (al pasar de 4 a 3 columnas la página se alarga y, si no, acabarías viendo otras piezas).
  const changeGridSize = (next: GridSize) => {
    if (next === gridSize) return;

    const headerBottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
    const items = Array.from(listRef.current?.children ?? []) as HTMLElement[];
    const anchor = items.find((li) => li.getBoundingClientRect().bottom > headerBottom + 8);
    const anchorId = anchor?.dataset.productId;
    const anchorTop = anchor?.getBoundingClientRect().top ?? 0;

    animateChange(() => {
      flushSync(() => setGridSize(next));
      // Si la lista ya estaba por debajo de la cabecera no hace falta mover nada
      if (anchorId && listRef.current && listRef.current.getBoundingClientRect().top < headerBottom) {
        const el = listRef.current.querySelector<HTMLElement>(`[data-product-id="${anchorId}"]`);
        if (el) window.scrollBy(0, el.getBoundingClientRect().top - anchorTop);
      }
    }, Math.max(0, anchor ? items.indexOf(anchor) : 0));
  };

  // Cambio de subcategoría: las piezas que siguen se recolocan, las demás se van y las nuevas aparecen
  const changeFilter = (next: ProductType | null) => {
    if (next === selectedFilter) return;
    animateChange(() => flushSync(() => setSelectedFilter(next)));
  };

  // Filtros únicos disponibles para esta categoría ("Nueva colección" siempre la primera)
  const uniqueFilters = Array.from(new Set(products.filter((p) => p.type).map((p) => p.type))) as ProductType[];
  const availableFilters = uniqueFilters.includes('Nueva colección')
    ? (['Nueva colección', ...uniqueFilters.filter((filter) => filter !== 'Nueva colección')] as ProductType[])
    : uniqueFilters;

  const filteredProducts = selectedFilter ? products.filter((p) => p.type === selectedFilter) : products;
  const count = filteredProducts.length;

  // Iconos del selector: en móvil 1 o 2 columnas; desde tablet, menos o más columnas
  const sizeOptions: { value: GridSize; label: string; mobileIcon: typeof faSquare; desktopIcon: typeof faSquare }[] = [
    { value: 'large', label: 'Ver piezas más grandes', mobileIcon: faSquare, desktopIcon: faTableCellsLarge },
    { value: 'small', label: 'Ver más piezas a la vez', mobileIcon: faTableCellsLarge, desktopIcon: faTableCells },
  ];

  return (
    <section aria-labelledby="category-title" className="mx-auto max-w-[1440px] px-gutter">
      {/* Móvil: título y, a la derecha, recuento + tamaño; debajo, los filtros.
          Desde tablet: filtros a la izquierda y recuento + tamaño a la derecha (el título ya se ve en la cabecera). */}
      <div className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 [grid-template-areas:'title_meta''filters_filters'] md:[grid-template-areas:'filters_meta']">
        <h1 id="category-title" className="font-display text-head [grid-area:title] md:sr-only">
          {title}
        </h1>

        <div className="min-w-0 [grid-area:filters]">
          {availableFilters.length > 0 && (
            <FilterButtons
              filters={availableFilters}
              selectedFilter={selectedFilter}
              onFilterChange={changeFilter}
            />
          )}
        </div>

        <div className="flex items-center gap-4 [grid-area:meta]">
          <p className="text-small text-muted tabular-nums" aria-live="polite">
            {count} {count === 1 ? 'pieza' : 'piezas'}
          </p>
          <div role="group" aria-label="Tamaño de las piezas" className="flex">
            {sizeOptions.map((option) => {
              const isActive = gridSize === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => changeGridSize(option.value)}
                  aria-pressed={isActive}
                  aria-label={option.label}
                  title={option.label}
                  className={`flex h-11 w-9 items-center justify-center transition-opacity duration-300 ${
                    isActive ? 'opacity-100' : 'opacity-35 hover:opacity-100'
                  }`}
                >
                  <FontAwesomeIcon icon={option.mobileIcon} className="text-[0.9375rem] md:hidden" />
                  <FontAwesomeIcon icon={option.desktopIcon} className="hidden text-[0.9375rem] md:block" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {count > 0 ? (
        <ul
          ref={listRef}
          key={cascadeKey}
          className={`grid gap-5 pt-5 md:pt-8 xl:gap-x-8 xl:gap-y-10 ${GRID[gridSize].cols} ${
            cascadeKey > 0 ? 'grid-cascade' : ''
          } ${entering ? 'grid-enter' : ''}`}
        >
          {filteredProducts.map((product, i) => (
            <li
              key={product.id}
              data-product-id={product.id}
              style={{ '--i': Math.min(Math.max(i - cascadeFrom, 0), 12) } as React.CSSProperties}
            >
              <ProductCard
                product={product}
                priority={i < 4}
                showCategory={false}
                sizes={GRID[gridSize].sizes}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="pt-14 text-body">
          {selectedFilter
            ? `Ahora mismo no hay piezas de «${selectedFilter}». Pregúntanos por WhatsApp: muchas se pueden encargar.`
            : 'Pronto habrá piezas nuevas en esta categoría.'}
        </p>
      )}
    </section>
  );
}
