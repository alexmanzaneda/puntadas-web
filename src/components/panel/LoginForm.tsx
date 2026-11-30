'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { createBrowserSupabase } from '@/lib/supabase-browser';

// Traduce los errores de Supabase a frases que entienda cualquiera
function friendlyError(message: string, status?: number): string {
  if (status === 429 || /rate limit|too many/i.test(message)) {
    return 'Has probado muchas veces seguidas. Espera unos minutos y vuelve a intentarlo.';
  }
  if (/invalid login credentials|invalid credentials/i.test(message)) {
    return 'El correo o la contraseña no son correctos. Revísalos y vuelve a probar.';
  }
  if (/not confirmed/i.test(message)) {
    return 'Tu cuenta todavía no está activada. Avisa a Alex o a Sara.';
  }
  return 'Algo ha fallado. Comprueba que tienes internet y vuelve a probar.';
}

// Entrar con correo y contraseña. La primera vez, el móvil ofrece guardar la contraseña:
// por eso los campos llevan autocomplete="email" / "current-password".
export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = async () => {
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Escribe tu correo completo, por ejemplo nombre@gmail.com.');
      return;
    }
    if (!password) {
      setError('Escribe tu contraseña.');
      return;
    }

    setBusy(true);
    const { error } = await createBrowserSupabase().auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      setBusy(false);
      setError(friendlyError(error.message, error.status));
      return;
    }
    router.replace('/panel');
    router.refresh();
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy) signIn();
      }}
    >
      <h1 className="panel-title">Entra en tu panel</h1>
      <p className="mt-4 text-body">Escribe tu correo y tu contraseña. Solo tendrás que hacerlo la primera vez.</p>

      <label htmlFor="email" className="panel-label mt-10">
        Tu correo
      </label>
      <input
        id="email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="panel-field mt-2"
      />

      <label htmlFor="password" className="panel-label mt-8">
        Tu contraseña
      </label>
      <div className="relative mt-2">
        <input
          id="password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="panel-field pr-24"
        />
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          aria-pressed={showPassword}
          aria-controls="password"
          className="absolute inset-y-0 right-0 min-w-20 px-4 text-body underline"
        >
          {showPassword ? 'Ocultar' : 'Ver'}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-body">
          {error}
        </p>
      )}

      <button type="submit" disabled={busy} className="panel-btn mt-8 w-full">
        {busy ? 'Entrando…' : 'Entrar'}
      </button>

      <p className="mt-8 text-body text-muted">
        ¿No recuerdas la contraseña? Avisa a Alex o a Sara y te ponen una nueva.
      </p>
    </form>
  );
}
