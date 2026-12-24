'use client';

import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons';

// Manda al cliente el enlace de su reseña: WhatsApp se abre con el mensaje escrito y solo hay que elegir el chat
export default function ShareInvite({ token, productName }: { token: string; productName: string | null }) {
  const [copied, setCopied] = useState<'yes' | 'failed' | null>(null);

  // El enlace apunta a la web desde la que se usa el panel; se calcula al pulsar porque en el servidor no se sabe
  const message = () =>
    `¡Hola! ¿Qué tal ${productName ? `tu ${productName}` : 'tu pieza'}? Nos ayudaría mucho que nos dejaras una reseña. ` +
    `Es un minuto y puedes añadir una foto: ${window.location.origin}/opinion/${token}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message());
      setCopied('yes');
    } catch {
      setCopied('failed');
    }
  };

  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(message())}`, '_blank', 'noopener')}
          className="panel-btn"
        >
          <FontAwesomeIcon icon={faWhatsapp} className="text-[1.25rem]" />
          Enviar por WhatsApp
        </button>
        <button type="button" onClick={copy} className="panel-btn-outline">
          Copiar el mensaje
        </button>
      </div>
      <p role="status" className="text-body">
        {copied === 'yes' && <span className="mt-3 block">Copiado. Pégalo en el chat del cliente.</span>}
        {copied === 'failed' && <span className="mt-3 block">No se ha podido copiar. Usa el botón de WhatsApp.</span>}
      </p>
    </div>
  );
}
