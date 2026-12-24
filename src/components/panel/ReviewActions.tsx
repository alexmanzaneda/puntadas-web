'use client';

import { useState, useTransition } from 'react';
import { deleteReview, setReviewStatus } from '@/app/panel/resenas/actions';
import type { ReviewStatus } from '@/lib/reviews';

// Botones de cada reseña según su estado. Aprobar y rechazar se pueden deshacer; borrar no, por eso pregunta antes
export default function ReviewActions({ id, status }: { id: string; status: ReviewStatus }) {
  const [isSaving, startSaving] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const run = (action: () => Promise<{ ok: boolean; error?: string }>) =>
    startSaving(async () => {
      setError(null);
      const result = await action();
      if (!result.ok) setError(result.error ?? null);
    });

  const isInvite = status === 'invited';

  return (
    <div className="mt-5">
      {confirming ? (
        <div role="group" aria-label="Confirmar borrado">
          <p className="text-body">
            {isInvite ? 'El enlace dejará de funcionar.' : 'Se borrarán el texto y la foto. No se puede recuperar.'}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" disabled={isSaving} onClick={() => run(() => deleteReview(id))} className="panel-btn">
              {isSaving ? 'Borrando…' : 'Sí, borrar'}
            </button>
            <button type="button" disabled={isSaving} onClick={() => setConfirming(false)} className="panel-btn-outline">
              No
            </button>
          </div>
        </div>
      ) : (
        <>
          {status === 'pending' && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => run(() => setReviewStatus(id, 'approved'))}
                className="panel-btn"
              >
                Aprobar
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => run(() => setReviewStatus(id, 'rejected'))}
                className="panel-btn-outline"
              >
                Rechazar
              </button>
            </div>
          )}
          {status !== 'pending' && (
            <div className="flex flex-wrap gap-x-8">
              {!isInvite && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => run(() => setReviewStatus(id, 'pending'))}
                  className="min-h-11 text-body underline"
                >
                  Volver a revisarla
                </button>
              )}
              <button type="button" onClick={() => setConfirming(true)} className="min-h-11 text-body underline">
                {isInvite ? 'Borrar el enlace' : 'Borrar para siempre'}
              </button>
            </div>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="mt-3 text-body">
          {error}
        </p>
      )}
    </div>
  );
}
