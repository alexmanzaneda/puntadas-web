import Image from 'next/image';
import Link from 'next/link';
import { categoryCovers, getCategoryRoute } from '@/lib/categories';

// El catálogo por categorías, como un índice: el nombre en grande y, a la derecha, una miniatura de su foto
// (como en el menú). El carrusel de la portada ya enseña las piezas: aquí no se repite otra fila de fotos.
export default function CategoryList() {
  return (
    <section className="pt-section" aria-labelledby="categorias-title">
      <div className="grid gap-10 px-gutter md:grid-cols-12 md:gap-x-8">
        <div className="md:col-span-4">
          <h2 id="categorias-title" className="text-head" data-reveal>
            Qué hay en el taller
          </h2>
          <p
            className="mt-5 max-w-[34ch] text-body"
            data-reveal
            style={{ '--delay': '80ms' } as React.CSSProperties}
          >
            Cuatro familias de piezas y muchas telas: vichy, pana, ikat, toile, flores.
          </p>
        </div>

        <ul className="space-y-6 md:col-span-7 md:col-start-6 md:space-y-8">
          {categoryCovers.map((cover, i) => (
            <li key={cover.category} data-reveal style={{ '--delay': `${i * 80}ms` } as React.CSSProperties}>
              <Link href={getCategoryRoute(cover.category)} className="group flex items-center justify-between gap-6">
                <span>
                  <span className="font-display text-head">
                    <span className="link-line">{cover.label}</span>
                  </span>
                  <span className="mt-1 hidden max-w-[44ch] text-small text-muted md:block">{cover.description}</span>
                </span>
                <span className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden bg-stone md:w-24">
                  <span className={`absolute inset-0 ${cover.blend === false ? '' : 'blend'}`}>
                    <Image src={cover.image} alt="" fill sizes="96px" className="img-zoom object-cover" />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
