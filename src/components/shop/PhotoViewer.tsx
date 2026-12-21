'use client';

import Image from 'next/image';
import { useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft, faChevronRight, faXmark } from '@fortawesome/free-solid-svg-icons';

interface PhotoViewerProps {
  images: string[];
  alt: string;
  initialIndex: number;
  // Avisa de la foto que se está viendo, para dejar la galería en ella al cerrar
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

// Aumento al ampliar (con un clic, o con doble toque en el móvil)
const ZOOM = 2.5;
// Distancia que hay que arrastrar la foto hacia abajo para cerrar (px)
const CLOSE_DISTANCE = 110;
// Ventana para contar dos toques como doble toque
const DOUBLE_TAP_MS = 300;

type Zoom = { scale: number; x: number; y: number };
const NO_ZOOM: Zoom = { scale: 1, x: 0, y: 0 };

type Gesture = {
  id: number;
  startX: number;
  startY: number;
  zoomX: number;
  zoomY: number;
  moved: boolean;
  mode: 'tap' | 'pan' | 'close';
};

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Visor de fotos a pantalla completa de la ficha. Es un <dialog> modal: queda por encima de la cabecera y del
// botón fijo de encargar, deja el resto de la página inactivo y devuelve el foco al cerrarse.
// Las fotos se piden a toda la resolución, pero solo al abrir el visor (antes no existe en la página).
export default function PhotoViewer({ images, alt, initialIndex, onIndexChange, onClose }: PhotoViewerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const lastTap = useRef({ time: 0, x: 0, y: 0 });
  const [current, setCurrent] = useState(initialIndex);
  const [zoom, setZoom] = useState<Zoom>(NO_ZOOM);
  const [dragging, setDragging] = useState(false);
  const [dragY, setDragY] = useState(0);

  const isZoomed = zoom.scale > 1;
  const hasMany = images.length > 1;

  // Abre el diálogo en la foto tocada y bloquea el scroll de la página mientras está abierto
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const track = trackRef.current;
    if (!dialog || !track) return;
    if (!dialog.open) dialog.showModal();
    track.scrollLeft = initialIndex * track.clientWidth;

    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previousOverflow;
      dialog.close();
    };
  }, [initialIndex]);

  const requestClose = () => onClose();

  const goTo = (index: number) => {
    const track = trackRef.current;
    if (!track || index < 0 || index >= images.length) return;
    setZoom(NO_ZOOM);
    track.scrollTo({ left: index * track.clientWidth, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };

  // La foto activa es la que ocupa más carril al deslizar; al cambiar de foto se deshace el aumento
  const handleScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    if (index !== current) {
      setCurrent(index);
      setZoom(NO_ZOOM);
      onIndexChange(index);
    }
  };

  // Cuánto se puede desplazar la foto ampliada sin que asome la piedra por los lados: se calcula con el
  // tamaño real de la foto dentro de la pantalla (va entera, `object-contain`)
  const panLimits = () => {
    const track = trackRef.current;
    const img = track?.children[current]?.querySelector('img');
    if (!track || !img) return { width: 0, height: 0, limitX: 0, limitY: 0 };
    const width = track.clientWidth;
    const height = track.clientHeight;
    const ratio = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1;
    const shownWidth = Math.min(width, height * ratio);
    const shownHeight = shownWidth / ratio;
    return {
      width,
      height,
      limitX: Math.max(0, (shownWidth * ZOOM - width) / 2),
      limitY: Math.max(0, (shownHeight * ZOOM - height) / 2),
    };
  };

  const clampZoom = (x: number, y: number): Zoom => {
    const { limitX, limitY } = panLimits();
    return {
      scale: ZOOM,
      x: Math.min(limitX, Math.max(-limitX, x)),
      y: Math.min(limitY, Math.max(-limitY, y)),
    };
  };

  // Amplía dejando bajo el dedo (o el ratón) el punto tocado
  const zoomAt = (clientX: number, clientY: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return NO_ZOOM;
    const offsetX = clientX - (rect.left + rect.width / 2);
    const offsetY = clientY - (rect.top + rect.height / 2);
    return clampZoom(offsetX * (1 - ZOOM), offsetY * (1 - ZOOM));
  };

  const toggleZoom = (clientX: number, clientY: number) => {
    setZoom(isZoomed ? NO_ZOOM : zoomAt(clientX, clientY));
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' || !event.isPrimary) return;
    gesture.current = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      zoomX: zoom.x,
      zoomY: zoom.y,
      moved: false,
      mode: isZoomed ? 'pan' : 'tap',
    };
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    // Con ratón, la foto ampliada sigue al cursor
    if (event.pointerType === 'mouse') {
      if (isZoomed) setZoom(zoomAt(event.clientX, event.clientY));
      return;
    }

    const g = gesture.current;
    if (!g || g.id !== event.pointerId) return;
    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;
    if (!g.moved && Math.hypot(dx, dy) > 10) {
      g.moved = true;
      // Arrastrar hacia abajo sin ampliar cierra el visor (el deslizamiento lateral lo hace el carril)
      if (g.mode === 'tap' && dy > 0 && Math.abs(dy) > Math.abs(dx)) g.mode = 'close';
      if (g.mode !== 'tap') {
        // Sigue el dedo aunque salga del carril (sin captura, el gesto funciona igual)
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {}
        setDragging(true);
      }
    }

    if (g.mode === 'pan') setZoom(clampZoom(g.zoomX + dx, g.zoomY + dy));
    if (g.mode === 'close') setDragY(Math.max(0, dy));
  };

  const endGesture = () => {
    gesture.current = null;
    setDragging(false);
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') {
      if (event.button === 0) toggleZoom(event.clientX, event.clientY);
      return;
    }

    const g = gesture.current;
    if (!g || g.id !== event.pointerId) return;
    endGesture();

    if (g.mode === 'close') {
      if (dragY > CLOSE_DISTANCE) requestClose();
      else setDragY(0);
      return;
    }

    if (g.moved) return;
    // Doble toque: amplía o vuelve al tamaño normal
    const now = performance.now();
    const tap = lastTap.current;
    if (now - tap.time < DOUBLE_TAP_MS && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) < 40) {
      toggleZoom(event.clientX, event.clientY);
      lastTap.current = { time: 0, x: 0, y: 0 };
    } else {
      lastTap.current = { time: now, x: event.clientX, y: event.clientY };
    }
  };

  const handlePointerCancel = () => {
    endGesture();
    setDragY(0);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDialogElement>) => {
    if (event.key === 'ArrowRight') goTo(current + 1);
    if (event.key === 'ArrowLeft') goTo(current - 1);
  };

  const iconButton =
    'flex h-11 w-11 items-center justify-center text-ink transition-opacity duration-300 hover:opacity-60 focus-visible:outline focus-visible:outline-1 focus-visible:outline-ink';

  return (
    <dialog
      ref={dialogRef}
      aria-label={`Fotos de ${alt}`}
      // Escape (y el botón Atrás de Android) piden cerrar: lo cierra la galería, que gestiona el historial
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onKeyDown={handleKeyDown}
      className="viewer-enter fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-hidden bg-stone p-0 text-ink backdrop:bg-transparent"
      style={{ opacity: dragY ? Math.max(0.35, 1 - dragY / 400) : undefined }}
    >
      <div
        ref={trackRef}
        onScroll={handleScroll}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        className={`flex h-full snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          isZoomed ? 'cursor-zoom-out touch-none overflow-hidden' : 'cursor-zoom-in overflow-x-auto [touch-action:pan-x_pinch-zoom]'
        }`}
        style={{
          transform: dragY ? `translate3d(0, ${dragY}px, 0)` : undefined,
          transition: dragging ? 'none' : 'transform 350ms var(--ease-out)',
        }}
      >
        {images.map((src, index) => {
          const isCurrent = index === current;
          const slideZoom = isCurrent ? zoom : NO_ZOOM;
          return (
            <div key={src} className="relative h-full w-full shrink-0 snap-center overflow-hidden bg-stone">
              <div className="blend absolute inset-0">
                <Image
                  src={src}
                  alt={hasMany ? `${alt}, foto ${index + 1} de ${images.length}` : alt}
                  fill
                  // Pide la foto a toda su resolución (2048 px) para poder ampliarla sin que se vea borrosa
                  sizes="200vw"
                  loading={index === initialIndex ? 'eager' : 'lazy'}
                  draggable={false}
                  className="select-none object-contain"
                  style={{
                    transform: `translate3d(${slideZoom.x}px, ${slideZoom.y}px, 0) scale(${slideZoom.scale})`,
                    // Al arrastrar con el dedo, sin retraso; con el ratón, la foto sigue al cursor con un poco de inercia
                    transition: dragging ? 'none' : isZoomed ? 'transform 200ms ease-out' : 'transform 350ms var(--ease-out)',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Contador y cerrar, arriba; flechas a los lados solo con ratón (en el móvil se desliza) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-gutter pt-3">
        <p className="text-small tabular-nums" aria-live="polite">
          {hasMany ? `${current + 1} / ${images.length}` : ''}
        </p>
        <button
          type="button"
          onClick={requestClose}
          aria-label="Cerrar fotos"
          className={`pointer-events-auto -mr-3 text-[1.25rem] ${iconButton}`}
        >
          <FontAwesomeIcon icon={faXmark} />
        </button>
      </div>

      {hasMany && (
        <>
          <button
            type="button"
            onClick={() => goTo(current - 1)}
            disabled={current === 0}
            aria-label="Foto anterior"
            className={`absolute left-gutter top-1/2 hidden -translate-y-1/2 disabled:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:flex ${iconButton}`}
          >
            <FontAwesomeIcon icon={faChevronLeft} />
          </button>
          <button
            type="button"
            onClick={() => goTo(current + 1)}
            disabled={current === images.length - 1}
            aria-label="Foto siguiente"
            className={`absolute right-gutter top-1/2 hidden -translate-y-1/2 disabled:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:flex ${iconButton}`}
          >
            <FontAwesomeIcon icon={faChevronRight} />
          </button>
        </>
      )}
    </dialog>
  );
}
