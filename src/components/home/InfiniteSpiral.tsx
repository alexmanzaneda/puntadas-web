'use client';

// Adaptado de InfiniteSpiral de React Bits (David Haz). Licencia: InfiniteSpiral.LICENSE.md.
// Cambios respecto al original:
// - Tarjetas limpias (sin borde, fondo translúcido ni sombra): un panel opaco del mismo tono que la
//   cabecera (arena al 62 % sobre hueso, como `.bar-glass` en globals.css), con la foto en `multiply`
//   dentro. La foto va un poco aclarada para que el gris del fondo de estudio pase a blanco y se funda
//   del todo con el panel (si no, queda un cuadrado gris más oscuro). La mezcla se queda dentro de cada
//   tarjeta: la de delante tapa por completo a la de detrás.
// - Desenfoque solo en las piezas que van por detrás del anillo, como lo haría una cámara.
// - `flip`: la espiral sube hacia la derecha en vez de bajar. `radiusRatio`: tope del radio
//   respecto al ancho (en el original, fijo en 0,36).
// - next/image y Link de Next en vez de <img> y <a>.
// - Con ratón se arrastra en vertical, como en el original. Con el dedo, el gesto vertical es para
//   bajar por la página (y la espiral gira con el scroll) y el horizontal la hace avanzar o retroceder
//   (`touch-action: pan-y`). La pausa al pasar por encima, solo con ratón (un toque no la deja pausada).
// - Con movimiento reducido no gira sola ni con el scroll (sí se puede arrastrar).
// - Invisible hasta el primer fotograma (si no, se verían todas las fotos amontonadas en el
//   centro) y después entra con un fundido. Fuera de pantalla no calcula nada.

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import Image from 'next/image';
import Link from 'next/link';

export interface InfiniteSpiralItem {
  id: string;
  src: string;
  alt: string;
  href: string;
}

export interface InfiniteSpiralProps {
  items: InfiniteSpiralItem[];
  label: string;
  speed?: number;
  direction?: 'up' | 'down';
  animationMode?: 'auto' | 'drag' | 'scroll' | 'all';
  radius?: number;
  // Tope del radio respecto al ancho del contenedor
  radiusRatio?: number;
  // La espiral sube de izquierda a derecha (en el original, baja)
  flip?: boolean;
  cardWidth?: number;
  cardHeight?: number;
  verticalSpacing?: number;
  perspective?: number;
  cardsPerTurn?: number;
  rotation?: number;
  cardTilt?: number;
  centerScale?: number;
  edgeFade?: number;
  edgeBlur?: number;
  pauseOnHover?: boolean;
  className?: string;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const modulo = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;
const smoothstep = (min: number, max: number, value: number) => {
  const x = clamp((value - min) / (max - min || 1), 0, 1);
  return x * x * (3 - 2 * x);
};

export default function InfiniteSpiral({
  items,
  label,
  speed = 0.55,
  direction = 'up',
  animationMode = 'auto',
  radius = 170,
  radiusRatio = 0.36,
  flip = false,
  cardWidth = 100,
  cardHeight = 100,
  verticalSpacing = 60,
  perspective = 1000,
  cardsPerTurn = 7,
  rotation = 0,
  cardTilt = 0,
  centerScale = 1.2,
  edgeFade = 0.3,
  edgeBlur = 6,
  pauseOnHover = true,
  className = '',
}: InfiniteSpiralProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const progressRef = useRef(0);
  const targetProgressRef = useRef(0);
  const autoSpeedRef = useRef(0);
  const hoveredRef = useRef(false);
  const visibleRef = useRef(true);
  const draggingRef = useRef(false);
  const lastPointerYRef = useRef(0);
  const startPointerYRef = useRef(0);
  // Gesto con el dedo: empieza a arrastrar solo cuando se mueve sobre todo en horizontal
  const touchRef = useRef<{ startX: number; startY: number; lastX: number; active: boolean } | null>(null);
  const dragMovedRef = useRef(false);
  const [ready, setReady] = useState(false);

  const dragEnabled = animationMode === 'drag' || animationMode === 'all';

  // Tamaño de la foto que se pide: la tarjeta de delante llega a ~1,45 × centerScale
  const imageSizes = useMemo(
    () => `${Math.round(cardWidth * centerScale * 1.45)}px`,
    [cardWidth, centerScale]
  );

  useEffect(() => {
    const root = rootRef.current;
    if (!root || items.length === 0) return;

    let frameId = 0;
    let previousTime = performance.now();
    let bounds = root.getBoundingClientRect();
    let firstFrame = true;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const scrollEnabled = animationMode === 'scroll' || animationMode === 'all';
    const scrollSpeedMultiplier = Math.max(speed, 0) / 0.55;
    let lastScrollY = window.scrollY;
    const resizeObserver = new ResizeObserver(() => {
      bounds = root.getBoundingClientRect();
    });
    resizeObserver.observe(root);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visibleRef.current = entry.isIntersecting;
    });
    intersectionObserver.observe(root);

    const handleScroll = () => {
      const nextScrollY = window.scrollY;
      const scrollDelta = nextScrollY - lastScrollY;
      lastScrollY = nextScrollY;
      if (!scrollEnabled || reducedMotion.matches || !visibleRef.current || scrollDelta === 0) return;
      targetProgressRef.current += clamp(
        (scrollDelta * scrollSpeedMultiplier) / Math.max(verticalSpacing * 2, 1),
        -1.5,
        1.5
      );
    };
    window.addEventListener('scroll', handleScroll, { passive: true });

    const render = (time: number) => {
      frameId = requestAnimationFrame(render);
      const delta = Math.min((time - previousTime) / 1000, 0.05);
      previousTime = time;
      // Fuera de pantalla no hay nada que pintar
      if (!visibleRef.current && !firstFrame) return;

      const autoEnabled = animationMode === 'auto' || animationMode === 'all';
      const motionPaused = draggingRef.current || (pauseOnHover && hoveredRef.current);
      const directionMultiplier = direction === 'down' ? -1 : 1;
      const desiredAutoSpeed =
        autoEnabled && !reducedMotion.matches && !motionPaused ? speed * directionMultiplier : 0;
      const speedBlend = 1 - Math.exp(-delta * 7);
      autoSpeedRef.current += (desiredAutoSpeed - autoSpeedRef.current) * speedBlend;
      targetProgressRef.current += autoSpeedRef.current * delta;

      const followBlend = 1 - Math.exp(-delta * (draggingRef.current ? 22 : 11));
      progressRef.current += (targetProgressRef.current - progressRef.current) * followBlend;

      const count = items.length;
      const half = count / 2;
      const width = Math.max(bounds.width, 1);
      const height = Math.max(bounds.height, 1);
      const fit = Math.min(1, width / (cardWidth * 2.8), height / (cardHeight * 2.35));
      const responsiveRadius = Math.min(radius, Math.max(72, width * radiusRatio)) * fit;
      const fadeStart = clamp(1 - edgeFade, 0, 0.98);
      const turnSize = Math.max(cardsPerTurn, 1);

      cardRefs.current.forEach((card, index) => {
        if (!card) return;
        const offset = modulo(index - progressRef.current + half, count) - half;
        const edge = Math.min(Math.abs(offset) / Math.max(half, 1), 1);
        const opacity = 1 - smoothstep(fadeStart, 1, edge);
        const focus = 1 - Math.min(Math.abs(offset) / Math.max(turnSize * 0.65, 1), 1);
        const scale = (1 + (centerScale - 1) * focus) * fit;
        const angle = offset * (360 / turnSize) + rotation;
        const angleRadians = (angle * Math.PI) / 180;
        const x = Math.sin(angleRadians) * responsiveRadius;
        const z = Math.cos(angleRadians) * responsiveRadius;
        const depthScale = clamp(perspective / Math.max(perspective - z, 1), 0.72, 1.45);
        const visualScale = scale * depthScale;
        const depth = (z / Math.max(responsiveRadius, 1) + 1) / 2;
        // 0 delante y a los lados, 1 justo detrás: solo se desenfoca lo que va por detrás del anillo
        const behind = clamp((0.5 - depth) * 2, 0, 1);
        const blur = edgeBlur * smoothstep(0.15, 1, behind);
        const y = offset * verticalSpacing * fit * (flip ? -1 : 1);
        card.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) rotateZ(${cardTilt}deg) scale(${visualScale})`;
        card.style.opacity = opacity.toFixed(3);
        card.style.filter = blur > 0.01 ? `blur(${blur.toFixed(2)}px)` : 'none';
        card.style.zIndex = String(Math.round(depth * 100000) + index);
        card.style.pointerEvents = opacity > 0.25 ? 'auto' : 'none';
        // Las que no se ven no reciben el foco del teclado
        card.tabIndex = opacity > 0.25 ? 0 : -1;
      });

      if (firstFrame) {
        firstFrame = false;
        setReady(true);
      }
    };

    frameId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener('scroll', handleScroll);
    };
  }, [
    items,
    speed,
    direction,
    animationMode,
    radius,
    perspective,
    cardWidth,
    cardHeight,
    verticalSpacing,
    cardsPerTurn,
    rotation,
    cardTilt,
    centerScale,
    edgeFade,
    edgeBlur,
    pauseOnHover,
    radiusRatio,
    flip,
  ]);

  const stopDragging = (event: ReactPointerEvent<HTMLDivElement>) => {
    touchRef.current = null;
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    event.currentTarget.style.cursor = 'grab';
  };

  const rootStyle: CSSProperties = {
    perspective: `${perspective}px`,
    cursor: dragEnabled ? 'grab' : undefined,
    // El navegador se queda el desplazamiento vertical; el horizontal llega a la espiral
    touchAction: dragEnabled ? 'pan-y' : undefined,
  };

  return (
    <div
      ref={rootRef}
      className={`relative isolate h-full w-full select-none overflow-hidden transition-opacity duration-700 ease-out ${
        ready ? 'opacity-100' : 'opacity-0'
      } ${className}`}
      style={rootStyle}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') hoveredRef.current = true;
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') hoveredRef.current = false;
      }}
      onPointerDown={(event) => {
        if (!dragEnabled) return;
        if (event.pointerType !== 'mouse') {
          touchRef.current = {
            startX: event.clientX,
            startY: event.clientY,
            lastX: event.clientX,
            active: false,
          };
          dragMovedRef.current = false;
          return;
        }
        if (event.button !== 0) return;
        draggingRef.current = true;
        dragMovedRef.current = false;
        lastPointerYRef.current = event.clientY;
        startPointerYRef.current = event.clientY;
        targetProgressRef.current = progressRef.current;
      }}
      onPointerMove={(event) => {
        const touch = touchRef.current;
        if (touch) {
          // Se activa al pasar de 8 px y solo si el gesto es más horizontal que vertical
          if (!touch.active) {
            const dx = event.clientX - touch.startX;
            const dy = event.clientY - touch.startY;
            if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
            touch.active = true;
            touch.lastX = event.clientX;
            draggingRef.current = true;
            dragMovedRef.current = true;
            targetProgressRef.current = progressRef.current;
            return;
          }
          // Deslizar hacia la izquierda trae al frente la pieza de la derecha, y al revés
          targetProgressRef.current -= (event.clientX - touch.lastX) / Math.max(verticalSpacing * 1.5, 1);
          touch.lastX = event.clientX;
          return;
        }
        if (!draggingRef.current) return;
        const pointerDelta = event.clientY - lastPointerYRef.current;
        lastPointerYRef.current = event.clientY;
        // Se queda con el puntero solo al empezar a arrastrar de verdad: si lo capturase al pulsar,
        // el clic iría a la espiral y no al enlace de la pieza (fallo del original)
        if (!dragMovedRef.current && Math.abs(event.clientY - startPointerYRef.current) > 4) {
          dragMovedRef.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          event.currentTarget.style.cursor = 'grabbing';
        }
        // Las piezas siguen al ratón: con la espiral invertida, al revés
        targetProgressRef.current += ((flip ? 1 : -1) * pointerDelta) / Math.max(verticalSpacing, 1);
      }}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onClickCapture={(event) => {
        // Después de arrastrar, soltar encima de una pieza no abre su ficha
        if (!dragMovedRef.current) return;
        event.preventDefault();
        event.stopPropagation();
        dragMovedRef.current = false;
      }}
    >
      <ul className="absolute inset-0" aria-label={label}>
        {items.map((item, index) => (
          <li key={item.id}>
            <Link
              ref={(node) => {
                cardRefs.current[index] = node;
              }}
              href={item.href}
              draggable={false}
              className="absolute left-1/2 top-1/2 block overflow-hidden bg-[color-mix(in_srgb,var(--sand)_62%,var(--paper))] [backface-visibility:hidden] [isolation:isolate] [will-change:transform,opacity,filter]"
              style={{ width: cardWidth, height: cardHeight }}
            >
              <Image
                src={item.src}
                alt={item.alt}
                fill
                sizes={imageSizes}
                priority={index < 3}
                draggable={false}
                className="object-cover mix-blend-multiply [filter:brightness(1.08)_contrast(1.06)]"
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
