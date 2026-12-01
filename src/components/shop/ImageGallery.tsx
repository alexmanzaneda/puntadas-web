'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';

interface ImageGalleryProps {
  images: string[];
  alt: string;
}

// Galería de la ficha: en móvil, carrusel con deslizamiento y contador; en escritorio, rejilla de dos columnas.
// Las dos versiones están en el HTML y solo se ve una: en el tamaño en que está oculta, su `sizes` dice 1px
// para que el navegador no descargue (ni precargue) la foto grande que no se va a ver.
export default function ImageGallery({ images, alt }: ImageGalleryProps) {
  const [current, setCurrent] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);

  // La foto activa es la que ocupa más carril al deslizar
  const handleScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    setCurrent(Math.round(track.scrollLeft / track.clientWidth));
  };

  return (
    <div>
      {/* Móvil: carrusel */}
      <div className="relative md:hidden">
        <div
          ref={trackRef}
          onScroll={handleScroll}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label={`Fotos de ${alt}`}
        >
          {images.map((src, index) => (
            <div key={src} className="relative aspect-[4/5] w-full shrink-0 snap-center bg-stone">
              <div className="blend absolute inset-0">
                <Image
                  src={src}
                  alt={`${alt}, foto ${index + 1} de ${images.length}`}
                  fill
                  priority={index === 0}
                  sizes="(min-width: 768px) 1px, 100vw"
                  className="object-cover"
                />
              </div>
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <p className="text-small absolute bottom-4 right-gutter bg-paper px-2 py-1 tabular-nums" aria-live="polite">
            {current + 1} / {images.length}
          </p>
        )}
      </div>

      {/* Escritorio: rejilla de dos columnas sin huecos. Con un número impar de fotos, la primera
          (la de catálogo) ocupa todo el ancho: panel de piedra limitado a la altura de la ventana, con
          la foto entera dentro (su fondo blanco se funde con la piedra). Cada foto cabe en la pantalla. */}
      <div className="hidden gap-4 md:grid md:grid-cols-2">
        {images.map((src, index) => {
          const isLead = index === 0 && images.length % 2 === 1;
          const photoAlt = images.length === 1 ? alt : `${alt}, foto ${index + 1} de ${images.length}`;

          return isLead ? (
            <div
              key={src}
              className="group relative col-span-2 aspect-[4/5] max-h-[calc(100svh-var(--header)-3rem)] w-full overflow-hidden bg-stone"
            >
              <div className="blend absolute inset-0">
                <Image
                  src={src}
                  alt={photoAlt}
                  fill
                  priority
                  sizes="(min-width: 768px) 55vw, 1px"
                  className="img-zoom object-contain"
                />
              </div>
            </div>
          ) : (
            <div key={src} className="group relative aspect-[4/5] overflow-hidden bg-stone">
              <div className="blend absolute inset-0">
                <Image
                  src={src}
                  alt={photoAlt}
                  fill
                  priority={index < 3}
                  sizes="(min-width: 768px) 28vw, 1px"
                  className="img-zoom object-cover"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
