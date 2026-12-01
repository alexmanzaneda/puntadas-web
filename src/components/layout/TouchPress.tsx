'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// Respuesta al dedo en las fichas de pieza (.product-card). En móvil no hay hover y :active dura
// lo que el toque (en iPhone ni se aplica), así que marcamos la ficha con data-pressed:
// - al apoyar el dedo (tras un instante, para no encender fichas al empezar a hacer scroll),
// - o al soltar, si fue un toque rápido,
// y la dejamos marcada hasta que carga la ficha del producto.
// Se apaga si el dedo se mueve (scroll), si fue una pulsación larga (menú del navegador),
// si la página se desplaza o se oculta, y como mucho a los 3 s. Nunca hay más de una ficha marcada.
const MOVE_TOLERANCE = 10; // px
const PRESS_DELAY = 60; // ms
const LONG_PRESS = 500; // ms: a partir de aquí no es un toque, es el menú de «abrir en pestaña nueva»
const SAFETY_CLEAR = 3000; // ms: por si la navegación no llega a producirse

export default function TouchPress() {
  const pathname = usePathname();

  useEffect(() => {
    let card: HTMLElement | null = null; // ficha bajo el dedo ahora mismo
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let pressTimer: number | undefined;
    let clearTimer: number | undefined;

    const clearAll = () => {
      window.clearTimeout(pressTimer);
      window.clearTimeout(clearTimer);
      document
        .querySelectorAll('.product-card[data-pressed]')
        .forEach((el) => el.removeAttribute('data-pressed'));
    };

    const press = (el: HTMLElement) => {
      clearAll();
      el.setAttribute('data-pressed', '');
      clearTimer = window.setTimeout(clearAll, SAFETY_CLEAR);
    };

    const cancel = () => {
      card = null;
      clearAll();
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' || !e.isPrimary) return;
      const target = (e.target as Element | null)?.closest<HTMLElement>('.product-card');
      clearAll();
      if (!target) return;
      card = target;
      startX = e.clientX;
      startY = e.clientY;
      startTime = performance.now();
      pressTimer = window.setTimeout(() => card && press(card), PRESS_DELAY);
    };

    const onMove = (e: PointerEvent) => {
      if (!card || e.pointerType !== 'touch') return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > MOVE_TOLERANCE) cancel();
    };

    const onUp = (e: PointerEvent) => {
      if (!card || e.pointerType !== 'touch') return;
      const target = card;
      card = null;
      window.clearTimeout(pressTimer);
      if (performance.now() - startTime > LONG_PRESS) {
        clearAll(); // pulsación larga: el navegador abre su menú, no hay navegación
        return;
      }
      press(target); // toque: se queda marcada hasta que cambia la página
    };

    // Si tras tocar no hay navegación y el usuario sigue moviéndose por la página, se apaga
    const onScroll = () => {
      if (!card) clearAll();
    };
    const onHide = () => {
      if (document.visibilityState === 'hidden') cancel();
    };

    document.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('pointercancel', cancel, { passive: true });
    document.addEventListener('contextmenu', cancel);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('scroll', onScroll, { passive: true });
    // Al volver atrás desde la caché del navegador, ninguna ficha debe seguir marcada
    window.addEventListener('pageshow', clearAll);

    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', cancel);
      document.removeEventListener('contextmenu', cancel);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pageshow', clearAll);
      clearAll();
    };
  }, [pathname]);

  return null;
}
