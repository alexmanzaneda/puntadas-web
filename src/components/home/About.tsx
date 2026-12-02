import Image from 'next/image';
import Link from 'next/link';

// El taller: retrato grande a un lado y, al otro, el título y un solo párrafo
export default function About() {
  return (
    <section className="pt-section" aria-labelledby="sobre-title">
      <div className="grid gap-12 px-gutter md:grid-cols-12 md:items-center md:gap-x-8">
        <div className="group relative aspect-[4/5] overflow-hidden bg-stone md:col-span-5" data-reveal>
          <Image
            src="/images/conchi.webp"
            alt="La artesana de Puntadas en su terraza de Barcelona, con su perro"
            fill
            sizes="(min-width: 768px) 40vw, 100vw"
            className="img-zoom object-cover object-[50%_30%]"
          />
        </div>

        <div className="md:col-span-6 md:col-start-7 lg:col-span-5 lg:col-start-8">
          <h2 id="sobre-title" className="text-head" data-reveal style={{ '--delay': '80ms' } as React.CSSProperties}>
            Cosido en casa
          </h2>

          {/* Solo lo que no cuenta ninguna otra sección de la home: quién cose y cómo se remata */}
          <p
            className="mt-8 max-w-[44ch] text-pretty text-body"
            data-reveal
            style={{ '--delay': '160ms' } as React.CSSProperties}
          >
            Sin producción en serie: cada pieza lleva su etiqueta y se revisa y se remata a mano, volante a volante. Por
            eso no hay dos iguales.
          </p>

          <Link
            href="/nosotros"
            className="btn-outline mt-10"
            data-reveal
            style={{ '--delay': '240ms' } as React.CSSProperties}
          >
            Conoce el taller
          </Link>
        </div>
      </div>
    </section>
  );
}
