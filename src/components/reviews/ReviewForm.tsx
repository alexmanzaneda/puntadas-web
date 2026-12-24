'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faStar as faStarEmpty } from '@fortawesome/free-regular-svg-icons';
import { faCheck, faStar } from '@fortawesome/free-solid-svg-icons';
import { submitReview } from '@/app/opinion/[token]/actions';
import { compressImage, newKey } from '@/lib/compress-image';
import { INSTAGRAM_URL } from '@/lib/constants';
import { capitalizeName, REVIEW_MAX_LENGTH, REVIEW_NAME_MAX_LENGTH, REVIEW_PHOTOS_BUCKET } from '@/lib/reviews';
import { createPublicBrowserSupabase } from '@/lib/supabase-browser';

type Field = 'name' | 'initial' | 'body' | 'rating' | 'photo' | 'consent';
type Errors = Partial<Record<Field, string>>;

interface Photo {
  blob: Blob;
  preview: string;
  path: string | null; // ya subida (si el envío falla después, al reintentar no se vuelve a subir)
}

function FieldError({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-2 text-body font-medium">
      {children}
    </p>
  );
}

// Cinco estrellas grandes. Son botones de opción de verdad: funcionan con teclado y lector de pantalla
function StarPicker({
  value,
  error,
  onChange,
}: {
  value: number;
  error?: string;
  onChange: (value: number) => void;
}) {
  const [hovered, setHovered] = useState(0);
  const shown = hovered || value;
  return (
    <fieldset aria-describedby={error ? 'rating-error' : undefined}>
      <legend className="panel-label">¿Cuántas estrellas le das?</legend>
      <div className="-ml-2 mt-2 flex" onPointerLeave={() => setHovered(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label
            key={n}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(n)}
            className="flex size-14 cursor-pointer items-center justify-center has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink"
          >
            <input
              id={n === 1 ? 'rating' : undefined}
              type="radio"
              name="rating"
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              className="sr-only"
            />
            <FontAwesomeIcon icon={n <= shown ? faStar : faStarEmpty} className="text-[1.875rem]" />
            <span className="sr-only">{n === 1 ? '1 estrella' : `${n} estrellas`}</span>
          </label>
        ))}
      </div>
      <FieldError id="rating-error">{error}</FieldError>
    </fieldset>
  );
}

// Formulario del cliente: nombre, texto, estrellas, foto, permiso y enviar.
// Usa los campos grandes del panel (.panel-*): se rellena casi siempre con el pulgar.
export default function ReviewForm({
  token,
  productName,
  thumbnail,
}: {
  token: string;
  productName: string | null;
  thumbnail: ReactNode;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const thanksTitle = useRef<HTMLHeadingElement>(null);
  const [name, setName] = useState('');
  const [initial, setInitial] = useState('');
  const [body, setBody] = useState('');
  const [rating, setRating] = useState(0);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  // Al enviar, el formulario desaparece: se vuelve arriba y el lector de pantalla lee el gracias
  useEffect(() => {
    if (!sent) return;
    window.scrollTo({ top: 0 });
    thanksTitle.current?.focus({ preventScroll: true });
  }, [sent]);

  const clearError = (field: Field) => setErrors((all) => ({ ...all, [field]: undefined }));

  const choosePhoto = async (file: File | undefined) => {
    if (!file) return;
    clearError('photo');
    setPreparing(true);
    try {
      const blob = await compressImage(file);
      if (photo) URL.revokeObjectURL(photo.preview);
      setPhoto({ blob, preview: URL.createObjectURL(blob), path: null });
    } catch (err) {
      console.error('Error preparando la foto:', err);
      setErrors((all) => ({ ...all, photo: 'No hemos podido abrir esa foto. Prueba con otra.' }));
    } finally {
      setPreparing(false);
    }
  };

  const removePhoto = () => {
    if (photo) URL.revokeObjectURL(photo.preview);
    setPhoto(null);
  };

  const uploadPhoto = async (): Promise<string | null> => {
    if (!photo) return null;
    if (photo.path) return photo.path;
    const path = `${token}/${newKey()}.${photo.blob.type === 'image/webp' ? 'webp' : 'jpg'}`;
    const { error } = await createPublicBrowserSupabase()
      .storage.from(REVIEW_PHOTOS_BUCKET)
      .upload(path, photo.blob, { contentType: photo.blob.type, upsert: false });
    if (error) throw error;
    setPhoto({ ...photo, path });
    return path;
  };

  const submit = async () => {
    setSendError(null);
    const found: Errors = {};
    if (!name.trim()) found.name = 'Escribe tu nombre.';
    if (!initial) found.initial = 'Falta la inicial.';
    if (!body.trim()) found.body = 'Cuéntanos algo, aunque sea una frase.';
    if (!rating) found.rating = 'Elige de 1 a 5 estrellas.';
    if (!consent) found.consent = 'Necesitamos tu permiso para poder publicarla.';
    setErrors(found);
    const first = (['name', 'initial', 'body', 'rating', 'consent'] as Field[]).find((field) => found[field]);
    if (first) {
      document.getElementById(first)?.focus();
      return;
    }

    setSending(true);
    try {
      let photoPath: string | null;
      try {
        photoPath = await uploadPhoto();
      } catch (err) {
        console.error('Error subiendo la foto:', err);
        setSendError('No se ha podido subir la foto. Vuelve a intentarlo o envía la reseña sin ella.');
        return;
      }
      const result = await submitReview({ token, name, initial, body, rating, photoPath, consent });
      if (result.ok) setSent(true);
      else setSendError(result.error);
    } catch (err) {
      console.error('Error enviando la reseña:', err);
      setSendError('No se ha podido enviar. Comprueba que tienes internet y vuelve a probar.');
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div role="status">
        <h1 ref={thanksTitle} tabIndex={-1} className="text-head outline-none">
          Gracias, {capitalizeName(name)}
        </h1>
        <p className="mt-6 max-w-[46ch] text-body">
          Ya tenemos tu reseña. La leeremos antes de publicarla en la web.
        </p>
        <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="btn-outline mt-8 w-full sm:w-auto">
          Ver nuestro Instagram
        </a>
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center gap-5">
        {thumbnail}
        <div>
          <h1 className="text-head">{productName ? `¿Qué tal tu ${productName}?` : '¿Qué tal tu pieza?'}</h1>
          <p className="mt-3 text-body">Cuéntanoslo en un minuto.</p>
        </div>
      </div>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!sending) submit();
        }}
        className="mt-10 space-y-10 [&_input]:scroll-mt-44 [&_textarea]:scroll-mt-44"
      >
        <div>
          <div className="grid grid-cols-[1fr_7rem] gap-x-3">
            <div>
              <label htmlFor="name" className="panel-label">
                Tu nombre
              </label>
              <input
                id="name"
                type="text"
                autoComplete="given-name"
                autoCapitalize="words"
                maxLength={REVIEW_NAME_MAX_LENGTH}
                value={name}
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'name-hint name-error' : 'name-hint'}
                onChange={(e) => {
                  setName(e.target.value);
                  clearError('name');
                }}
                className="panel-field mt-3"
              />
            </div>
            <div>
              <label htmlFor="initial" className="panel-label">
                <span aria-hidden="true">Inicial</span>
                <span className="sr-only">Inicial de tu apellido</span>
              </label>
              <input
                id="initial"
                type="text"
                autoComplete="off"
                autoCapitalize="characters"
                value={initial}
                aria-invalid={!!errors.initial}
                aria-describedby={errors.initial ? 'name-hint initial-error' : 'name-hint'}
                onChange={(e) => {
                  // Solo una letra: si escriben el apellido entero, nos quedamos con la primera
                  setInitial((e.target.value.match(/\p{L}/u)?.[0] ?? '').toLocaleUpperCase('es'));
                  clearError('initial');
                }}
                className="panel-field mt-3 text-center"
              />
            </div>
          </div>
          <p id="name-hint" className="panel-hint mt-2">
            Solo la inicial del apellido. Saldrá así: Marta G.
          </p>
          <FieldError id="name-error">{errors.name}</FieldError>
          <FieldError id="initial-error">{errors.initial}</FieldError>
        </div>

        <div>
          <label htmlFor="body" className="panel-label">
            Tu reseña
          </label>
          <p id="body-hint" className="panel-hint">
            Cómo es, cómo la usas o para quién era.
          </p>
          <textarea
            id="body"
            rows={5}
            maxLength={REVIEW_MAX_LENGTH}
            value={body}
            aria-invalid={!!errors.body}
            aria-describedby={errors.body ? 'body-hint body-error' : 'body-hint'}
            onChange={(e) => {
              setBody(e.target.value);
              clearError('body');
            }}
            className="panel-field mt-3"
          />
          {body.length > REVIEW_MAX_LENGTH - 100 && (
            <p className="panel-hint">Te quedan {REVIEW_MAX_LENGTH - body.length} letras.</p>
          )}
          <FieldError id="body-error">{errors.body}</FieldError>
        </div>

        <StarPicker
          value={rating}
          error={errors.rating}
          onChange={(value) => {
            setRating(value);
            clearError('rating');
          }}
        />

        <div>
          <h2 className="panel-label">
            Una foto <span className="text-muted">(si quieres)</span>
          </h2>
          <p className="panel-hint">Nos encanta ver las piezas en su sitio.</p>
          {photo && (
            <div className="mt-4 flex items-end gap-5">
              {/* Vista previa de una foto recién elegida (blob:), por eso no next/image */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.preview} alt="La foto que has elegido" className="max-h-64 max-w-[60%] bg-stone" />
              <button type="button" onClick={removePhoto} className="min-h-11 text-body underline">
                Quitar
              </button>
            </div>
          )}
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
            onChange={(e) => {
              choosePhoto(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            disabled={preparing}
            onClick={() => fileInput.current?.click()}
            className="panel-btn-outline mt-4 w-full"
          >
            {preparing ? 'Preparando la foto…' : photo ? 'Cambiar la foto' : 'Añadir una foto'}
          </button>
          <div role="alert">
            <FieldError id="photo-error">{errors.photo}</FieldError>
          </div>
        </div>

        <div>
          <label className="flex cursor-pointer gap-4 bg-stone p-4">
            <span className="relative mt-0.5 size-7 shrink-0">
              <input
                id="consent"
                type="checkbox"
                checked={consent}
                aria-invalid={!!errors.consent}
                aria-describedby={errors.consent ? 'consent-hint consent-error' : 'consent-hint'}
                onChange={(e) => {
                  setConsent(e.target.checked);
                  clearError('consent');
                }}
                className="size-7 cursor-pointer appearance-none border border-ink bg-paper checked:bg-ink"
              />
              {consent && (
                <FontAwesomeIcon
                  icon={faCheck}
                  className="pointer-events-none absolute inset-0 m-auto text-[1rem] text-paper"
                />
              )}
            </span>
            <span className="text-body">
              Doy permiso a Puntadas para publicar en su web esta reseña, con mi nombre, mi inicial y la foto si la añado.
            </span>
          </label>
          <p id="consent-hint" className="panel-hint mt-2">
            Puedes pedirnos que la quitemos cuando quieras.{' '}
            <Link href="/politica-privacidad" target="_blank" className="underline">
              Privacidad
            </Link>
          </p>
          <FieldError id="consent-error">{errors.consent}</FieldError>
        </div>

        <div>
          <div role="alert">{sendError && <p className="mb-4 text-body font-medium">{sendError}</p>}</div>
          <button type="submit" disabled={sending || preparing} className="panel-btn w-full">
            {sending ? 'Enviando…' : 'Enviar reseña'}
          </button>
        </div>
      </form>
    </>
  );
}
