'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import PhotoViewer from './PhotoViewer';

interface ImageGalleryProps {
  images: string[];
  alt: string;
}

// Galería de la ficha: en móvil y tablet en vertical, carrusel con deslizamiento y contador; con la composición
// en dos columnas (`split:`, tablet en horizontal y escritorio), rejilla de dos columnas.
// Las dos versiones están en el HTML y solo se ve una: en el tamaño en que está oculta, su `sizes` dice 1px
// para que el navegador no descargue (ni precargue) la foto grande que no se va a ver.
// Al tocar una foto se abre a pantalla completa (PhotoViewer). Las consultas de `sizes`
// repiten la de la pantalla `split` de tailwind.config.ts: escritorio (desde 1280 px), tablet en horizontal
// y el resto (móvil y tablet en vertical).
const splitSizes = (desktop: string, tabletLandscape: string, otherwise: string) =>
  `(min-width: 1280px) ${desktop}, (min-width: 768px) and (orientation: landscape) ${tabletLandscape}, ${otherwise}`;

export default function ImageGallery({ images, alt }: ImageGalleryProps) {
  const [current, setCurrent] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);

  // Foto abierta a pantalla completa (null: visor cerrado)
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  // El visor ocupa una entrada del historial (misma URL), para que el botón Atrás del móvil lo cierre en
  // lugar de salir de la ficha. Al volver atrás, se cierra.
  useEffect(() => {
    const handlePopState = () => {
      if (!window.history.state?.photoViewer) setViewerIndex(null);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Última foto vista en el visor: al cerrarlo (con la ×, Escape o Atrás), el carrusel del móvil se queda en ella
  const lastViewedRef = useRef(0);
  useEffect(() => {
    const track = trackRef.current;
    if (viewerIndex === null && track) track.scrollLeft = lastViewedRef.current * track.clientWidth;
  }, [viewerIndex]);

  const openViewer = (index: number) => {
    lastViewedRef.current = index;
    window.history.pushState({ ...window.history.state, photoViewer: true }, '');
    setViewerIndex(index);
  };

  const closeViewer = () => {
    if (window.history.state?.photoViewer) window.history.back();
    else setViewerIndex(null);
  };

  // La foto activa es la que ocupa más carril al deslizar
  const handleScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    setCurrent(Math.round(track.scrollLeft / track.clientWidth));
  };

  return (
    // Al llegar, las fotos aparecen con un fundido (sin escalar). Va en este contenedor y no en las capas
    // `.blend`: con la opacidad en la capa, el fondo blanco de la foto dejaría de fundirse con la piedra.
    <div className="photo-enter">
      {/* Móvil y tablet en vertical: carrusel. En el móvil, fotos 4:5; en la tablet, la foto ocupa el ancho
          y deja debajo sitio para el nombre y el botón de encargar, que así entran en la primera pantalla */}
      <div className="relative split:hidden">
        <div
          ref={trackRef}
          onScroll={handleScroll}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label={`Fotos de ${alt}`}
        >
          {images.map((src, index) => (
            <div key={src} className="relative aspect-[4/5] w-full shrink-0 snap-center bg-stone md:aspect-auto md:h-[calc(100svh-var(--header)-14rem)]">
              <div className="blend absolute inset-0">
                <Image
                  src={src}
                  alt={`${alt}, foto ${index + 1} de ${images.length}`}
                  fill
                  priority={index === 0}
                  sizes={splitSizes('1px', '1px', '100vw')}
                  className="object-cover"
                />
              </div>
              <button
                type="button"
                onClick={() => openViewer(index)}
                aria-label={`Ver la foto ${index + 1} a pantalla completa`}
                className="absolute inset-0 [-webkit-tap-highlight-color:transparent]"
              />
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <p className="text-small absolute bottom-4 right-gutter bg-paper px-2 py-1 tabular-nums" aria-live="polite">
            {current + 1} / {images.length}
          </p>
        )}
      </div>

      {/* Escritorio (desde 1280 px): rejilla de dos columnas sin huecos. Con un número impar de fotos, la
          primera (la de catálogo) ocupa todo el ancho: panel de piedra limitado a la altura de la ventana, con
          la foto entera dentro (su fondo blanco se funde con la piedra).
          Tablet en horizontal: la columna es estrecha y por parejas quedarían pequeñas, así que van de una en
          una, en paneles a todo el ancho de la columna. Siempre, cada foto cabe entera en la pantalla. */}
      <div className="hidden gap-4 split:grid xl:grid-cols-2">
        {images.map((src, index) => {
          const isLead = index === 0 && images.length % 2 === 1;
          const photoAlt = images.length === 1 ? alt : `${alt}, foto ${index + 1} de ${images.length}`;

          return isLead ? (
            <div
              key={src}
              className="group relative aspect-[4/5] max-h-[calc(100svh-var(--header)-3rem)] w-full overflow-hidden bg-stone xl:col-span-2"
            >
              <div className="blend absolute inset-0">
                <Image
                  src={src}
                  alt={photoAlt}
                  fill
                  priority
                  sizes={splitSizes('55vw', '55vw', '1px')}
                  className="img-zoom object-contain"
                />
              </div>
              <ViewerButton index={index} onOpen={openViewer} />
            </div>
          ) : (
            <div
              key={src}
              className="group relative aspect-[4/5] max-h-[calc(100svh-var(--header)-3rem)] w-full overflow-hidden bg-stone"
            >
              <div className="blend absolute inset-0">
                <Image
                  src={src}
                  alt={photoAlt}
                  fill
                  priority={index < 3}
                  sizes={splitSizes('28vw', '55vw', '1px')}
                  // De una en una, el panel puede ser más ancho que la foto (sobre todo en pantallas bajas):
                  // entera dentro, con piedra alrededor, sin recortar el bolso. Por parejas, 4:5 y a sangre.
                  className="img-zoom object-contain xl:object-cover"
                />
              </div>
              <ViewerButton index={index} onOpen={openViewer} />
            </div>
          );
        })}
      </div>

      {viewerIndex !== null && (
        <PhotoViewer
          images={images}
          alt={alt}
          initialIndex={viewerIndex}
          onIndexChange={(index) => (lastViewedRef.current = index)}
          onClose={closeViewer}
        />
      )}
    </div>
  );
}

// Capa sobre cada foto de la rejilla que la abre a pantalla completa
function ViewerButton({ index, onOpen }: { index: number; onOpen: (index: number) => void }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(index)}
      aria-label={`Ver la foto ${index + 1} a pantalla completa`}
      className="absolute inset-0 cursor-zoom-in focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ink"
    />
  );
}
