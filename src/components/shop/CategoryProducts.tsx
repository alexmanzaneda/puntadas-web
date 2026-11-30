'use client';

import { useState } from 'react';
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

// Parte interactiva de la página de categoría: título, filtros por tipo, recuento, tamaño de la rejilla y piezas
export default function CategoryProducts({ title, products }: CategoryProductsProps) {
  const [selectedFilter, setSelectedFilter] = useState<ProductType | null>(null);
  const [gridSize, setGridSize] = useState<GridSize>('small');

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
              onFilterChange={setSelectedFilter}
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
                  onClick={() => setGridSize(option.value)}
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
        <ul className={`grid gap-3 pt-5 md:gap-5 md:pt-8 xl:gap-x-8 xl:gap-y-10 ${GRID[gridSize].cols}`}>
          {filteredProducts.map((product, i) => (
            <li key={product.id}>
              <ProductCard product={product} priority={i < 4} showCategory={false} sizes={GRID[gridSize].sizes} />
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
