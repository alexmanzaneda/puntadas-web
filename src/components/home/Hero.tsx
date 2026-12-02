import Link from 'next/link';
import Image from 'next/image';
import { getCategoryRoute } from '@/lib/categories';
import type { PublicProduct } from '@/types';

interface HeroProps {
  // La primera novedad: la pieza que protagoniza la portada (las demás van en Novedades)
  product?: PublicProduct;
}

// Primera pantalla: el titular y una sola pieza, grande, sobre su panel de piedra.
// Pantallas anchas: titular a la izquierda y la pieza a la derecha, entera en la ventana.
// Móvil y tablet en vertical: primero el titular y el botón, debajo la pieza.
export default function Hero({ product }: HeroProps) {
  return (
    <section aria-labelledby="hero-title" className="pt-10 md:pt-14 split:pt-6">
      <div className="grid gap-12 px-gutter split:min-h-[calc(100svh-var(--header)-1.5rem)] split:grid-cols-12 split:items-center split:gap-x-8">
        <div className="split:col-span-5 split:pr-8">
          <h1 id="hero-title" className="text-balance text-head" data-reveal>
            Bolsos y accesorios cosidos a mano en Barcelona
          </h1>
          <p
            className="mt-6 max-w-[40ch] text-pretty text-body"
            data-reveal
            style={{ '--delay': '120ms' } as React.CSSProperties}
          >
            Cada pieza se corta y se cose en casa, una a una, y casi todas se pueden encargar en la tela que tú elijas.
          </p>
          <div
            className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4"
            data-reveal
            style={{ '--delay': '200ms' } as React.CSSProperties}
          >
            <Link href={getCategoryRoute('Bolso')} className="btn">
              Ver la colección
            </Link>
            <Link href="/#personaliza" className="link-line text-small">
              Personalizar una pieza
            </Link>
          </div>
        </div>

        {product && (
          // Panel cuadrado, como las fotos de catálogo (así no se nota su fondo). En pantallas anchas,
          // a la altura justa para que panel y nombre quepan bajo la cabecera; en móvil y tablet, a todo el ancho.
          <Link
            href={`/product/${product.id}`}
            className="product-card flex w-full flex-col split:col-span-7 split:mb-6 split:w-fit split:justify-self-end"
            data-reveal
            style={{ '--delay': '80ms' } as React.CSSProperties}
          >
            <div className="relative aspect-square overflow-hidden split:h-[calc(100svh-var(--header)-8.5rem)]">
              <div className="product-card-img blend absolute inset-0">
                <Image
                  src={product.images[0]}
                  alt={product.name}
                  fill
                  priority
                  sizes="(min-width: 1280px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
            </div>
            <div className="px-4 pb-5 pt-3 md:px-5 md:pb-6">
              <h2 className="font-display text-lead">
                <span className="link-line">{product.name}</span>
              </h2>
            </div>
          </Link>
        )}
      </div>
    </section>
  );
}
