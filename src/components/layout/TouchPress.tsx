'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// Respuesta al dedo en las fichas de pieza (.product-card). En móvil no hay hover y :active dura
// lo que el toque (en iPhone ni se aplica), así que marcamos la ficha con data-pressed:
// - al apoyar el dedo (tras un instante, para no encender fichas al empezar a hacer scroll),
// - o al soltar, si fue un toque rápido,
// y la dejamos marcada hasta que carga la ficha del producto. Si el dedo se mueve, es scroll: se cancela.
const MOVE_TOLERANCE = 10; // px
const PRESS_DELAY = 70; // ms
const SAFETY_CLEAR = 4000; // ms: por si la navegación no llega a producirse

export default function TouchPress() {
  const pathname = usePathname();

  useEffect(() => {
    let card: HTMLElement | null = null;
    let startX = 0;
    let startY = 0;
    let pressTimer: number | undefined;
    let clearTimer: number | undefined;

    const press = (el: HTMLElement) => {
      el.setAttribute('data-pressed', '');
      window.clearTimeout(clearTimer);
      clearTimer = window.setTimeout(() => el.removeAttribute('data-pressed'), SAFETY_CLEAR);
    };

    const cancel = () => {
      window.clearTimeout(pressTimer);
      card?.removeAttribute('data-pressed');
      card = null;
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      const target = (e.target as Element | null)?.closest<HTMLElement>('.product-card');
      if (!target) return;
      card = target;
      startX = e.clientX;
      startY = e.clientY;
      pressTimer = window.setTimeout(() => card && press(card), PRESS_DELAY);
    };

    const onMove = (e: PointerEvent) => {
      if (!card || e.pointerType !== 'touch') return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > MOVE_TOLERANCE) cancel();
    };

    const onUp = (e: PointerEvent) => {
      if (!card || e.pointerType !== 'touch') return;
      window.clearTimeout(pressTimer);
      press(card); // toque rápido: se marca igualmente y se queda hasta que cambia la página
      card = null;
    };

    // Al volver atrás desde la caché del navegador, ninguna ficha debe seguir marcada
    const clearAll = () =>
      document.querySelectorAll('.product-card[data-pressed]').forEach((el) => el.removeAttribute('data-pressed'));

    document.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('pointercancel', cancel, { passive: true });
    window.addEventListener('pageshow', clearAll);

    return () => {
      window.clearTimeout(pressTimer);
      window.clearTimeout(clearTimer);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', cancel);
      window.removeEventListener('pageshow', clearAll);
      clearAll();
    };
  }, [pathname]);

  return null;
}
