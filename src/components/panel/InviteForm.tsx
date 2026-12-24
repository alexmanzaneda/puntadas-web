'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { createInvite } from '@/app/panel/resenas/actions';
import ShareInvite from '@/components/panel/ShareInvite';

// Crear el enlace para un cliente y, sin cambiar de pantalla, mandárselo
export default function InviteForm() {
  const [customer, setCustomer] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  if (token) {
    return (
      <div>
        <h1 className="panel-title">Enlace para {customer.trim()}</h1>
        <p className="mb-6 mt-4 text-body">
          Pulsa el botón, elige su chat y envía el mensaje. El enlace sirve para una sola reseña.
        </p>
        <ShareInvite token={token} />
        <Link href="/panel/resenas" className="link-line mt-10 text-body">
          ← Volver a las reseñas
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        if (!customer.trim()) return setError('Escribe para quién es.');
        startSaving(async () => {
          const result = await createInvite(customer);
          if (result.ok) setToken(result.token);
          else setError(result.error);
        });
      }}
    >
      <Link href="/panel/resenas" className="link-line text-body">
        ← Reseñas
      </Link>
      <h1 className="panel-title mt-6">Pedir una reseña</h1>

      <label htmlFor="customer" className="panel-label mt-8">
        ¿Para quién es?
      </label>
      <p className="panel-hint">Solo lo ves tú, para saber de quién es cada reseña.</p>
      <input
        id="customer"
        type="text"
        autoComplete="off"
        autoCapitalize="words"
        maxLength={80}
        value={customer}
        onChange={(e) => setCustomer(e.target.value)}
        className="panel-field mt-3"
      />

      {error && (
        <p role="alert" className="mt-6 text-body">
          {error}
        </p>
      )}
      <button type="submit" disabled={isSaving} className="panel-btn mt-8 w-full">
        {isSaving ? 'Creando…' : 'Crear el enlace'}
      </button>
    </form>
  );
}
