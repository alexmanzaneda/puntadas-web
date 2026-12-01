'use client';

import { useEffect, useState } from 'react';
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

interface OrderButtonProps {
  href: string;
  /** id de la sección que viene después de la pieza («Más bolsos»); si no existe, se usa el footer */
  hideFromId: string;
}

// Único botón «Encargar por WhatsApp» de la ficha.
// En móvil va fijo abajo a todo el ancho (en iPhone deja sitio a la barra de inicio) y se esconde al
// llegar a «Más bolsos»: ahí ya miras otras piezas y parecería que encarga la tarjeta que tienes delante.
// Al volver hacia arriba, reaparece. Desde tablet está en su sitio de la columna y no se esconde nunca.
// Sin JavaScript se queda siempre visible.
export default function OrderButton({ href, hideFromId }: OrderButtonProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [pastProduct, setPastProduct] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(max-width: 767px)');
    const onChange = () => setIsMobile(query.matches);
    onChange();
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const target = document.getElementById(hideFromId) ?? document.querySelector('footer');
    if (!target) return;

    // Se esconde en cuanto el principio de la sección asoma por encima del botón (56 px)
    // y sigue escondido mientras la sección o lo que hay después está en pantalla
    const observer = new IntersectionObserver(
      ([entry]) => setPastProduct(entry.isIntersecting || entry.boundingClientRect.top < 0),
      { rootMargin: '0px 0px -56px 0px' },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [hideFromId]);

  const hidden = isMobile && pastProduct;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      className={`btn fixed inset-x-0 bottom-0 z-40 min-h-[calc(3.5rem+env(safe-area-inset-bottom))] w-full pb-[env(safe-area-inset-bottom)] transition-[transform,background-color] duration-[400ms] ease-out motion-reduce:transition-none md:static md:min-h-12 md:pb-0 ${
        hidden ? 'pointer-events-none translate-y-full' : ''
      }`}
    >
      <FontAwesomeIcon icon={faWhatsapp} className="text-[1.125rem]" />
      Encargar por WhatsApp
    </a>
  );
}
