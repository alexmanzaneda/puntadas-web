'use client';

import { useEffect, useRef, useState } from 'react';
import { faShareFromSquare } from '@fortawesome/free-regular-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

interface ShareButtonProps {
  productName: string;
  productId: string;
  className?: string;
}

// Compartir la pieza: menú nativo del móvil o, si no lo hay, copiar el enlace.
// Es un icono solo (va junto al nombre); al copiar, un aviso breve debajo.
export default function ShareButton({ productName, productId, className = '' }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const shareUrl = `https://puntadasbcn.com/product/${productId}`;
  const shareText = `${productName}, de Puntadas. Cosido a mano en Barcelona.`;

  useEffect(() => () => clearTimeout(timer.current), []);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Error copiando el enlace:', err);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Puntadas', text: shareText, url: shareUrl });
      } catch (err) {
        // Cancelar el menú de compartir no es un error
        if ((err as Error).name !== 'AbortError') console.error('Error compartiendo:', err);
      }
    } else {
      copyToClipboard();
    }
  };

  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        onClick={handleShare}
        aria-label="Compartir esta pieza"
        className="-mr-3 flex h-11 w-11 items-center justify-center text-[1.125rem] text-ink transition-opacity duration-500 hover:opacity-60"
      >
        <FontAwesomeIcon icon={faShareFromSquare} />
      </button>
      <p
        aria-live="polite"
        className={`pointer-events-none absolute right-0 top-full whitespace-nowrap text-small text-muted transition-opacity duration-500 ${
          copied ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {copied ? 'Enlace copiado' : ''}
      </p>
    </div>
  );
}
