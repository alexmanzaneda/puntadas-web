'use client';

import { useState, useTransition } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import { changeReviewLink } from '@/app/panel/resenas/actions';

// Pedir una reseña: siempre el mismo enlace. WhatsApp se abre con el mensaje escrito y solo hay que elegir el chat
export function ShareReviewLink({ token }: { token: string }) {
  const [copied, setCopied] = useState<'yes' | 'failed' | null>(null);

  // El enlace apunta a la web desde la que se usa el panel; se calcula al pulsar porque en el servidor no se sabe
  const message = () =>
    '¡Hola! ¿Qué tal con tu encargo? Nos ayudaría mucho que nos dejaras una reseña. ' +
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
    <div className="mt-5">
      <div className="grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(message())}`, '_blank', 'noopener')}
          className="panel-btn"
        >
          <FontAwesomeIcon icon={faWhatsapp} className="text-[1.25rem]" />
          Pedir por WhatsApp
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

// Por si llega spam: crea un enlace nuevo y el anterior deja de funcionar. Pregunta antes, porque no se deshace
export function ChangeReviewLink() {
  const [step, setStep] = useState<'idle' | 'confirming' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  if (step !== 'confirming') {
    return (
      <div>
        <button type="button" onClick={() => setStep('confirming')} className="min-h-11 text-body underline">
          Cambiar el enlace
        </button>
        <p role="status" className="text-body">
          {step === 'done' && 'Enlace cambiado. Los mensajes que envíes a partir de ahora llevan el nuevo.'}
        </p>
      </div>
    );
  }

  return (
    <div role="group" aria-label="Confirmar el cambio de enlace">
      <p className="text-body">
        El enlace que ya has enviado dejará de funcionar. Hazlo solo si te llegan reseñas falsas. ¿Lo cambias?
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={isSaving}
          onClick={() =>
            startSaving(async () => {
              setError(null);
              const result = await changeReviewLink();
              if (result.ok) setStep('done');
              else setError(result.error);
            })
          }
          className="panel-btn"
        >
          {isSaving ? 'Cambiando…' : 'Sí, cambiar'}
        </button>
        <button type="button" disabled={isSaving} onClick={() => setStep('idle')} className="panel-btn-outline">
          No
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-body">
          {error}
        </p>
      )}
    </div>
  );
}
