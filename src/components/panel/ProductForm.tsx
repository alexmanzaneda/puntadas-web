'use client';

import { useRouter } from 'next/navigation';
import { useId, useRef, useState, useTransition } from 'react';
import { saveProduct, type SaveProductInput } from '@/app/panel/actions';
import { categoryCovers } from '@/lib/categories';
import { PRODUCT_IMAGES_BUCKET, resolveImagePath } from '@/lib/images';
import type { PanelCollection } from '@/lib/panel';
import { createBrowserSupabase } from '@/lib/supabase-browser';
import type { ProductCategory } from '@/types';

const MAX_IMAGES = 10;
const MAX_SIDE = 1600; // lado largo en píxeles: nítido en la web y ~150-300 KB en webp

export interface ProductFormValues {
  id: string | null;
  name: string;
  description: string;
  category: ProductCategory | null;
  collection: string | null;
  inStock: boolean;
  isVisible: boolean;
  isFeatured: boolean;
  price: number | null;
  images: string[];
}

interface Photo {
  key: string;
  path: string | null; // null mientras se sube
  preview: string;
  status: 'ready' | 'uploading' | 'error';
}

// La foto del móvil se reduce y se convierte a webp en el propio teléfono antes de subirla.
// Safari antiguo no sabe crear webp: entonces se usa jpeg.
async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() =>
    createImageBitmap(file)
  );
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const toBlob = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  let blob = await toBlob('image/webp', 0.82);
  if (!blob || blob.type !== 'image/webp') blob = await toBlob('image/jpeg', 0.85);
  if (!blob) throw new Error('No se ha podido preparar la foto');
  return blob;
}

// Nombre único para cada foto. randomUUID solo existe en https; en la red local (http) se usa el plan B.
function newKey(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// Pregunta de sí o no con dos botones grandes y las respuestas escritas
function YesNo({
  label,
  hint,
  value,
  onChange,
  yes,
  no,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  yes: string;
  no: string;
}) {
  const id = useId();
  return (
    <fieldset aria-describedby={hint ? `${id}-hint` : undefined}>
      <legend className="panel-label">{label}</legend>
      {hint && (
        <p id={`${id}-hint`} className="panel-hint">
          {hint}
        </p>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" aria-pressed={value} onClick={() => onChange(true)} className="panel-choice">
          {yes}
        </button>
        <button type="button" aria-pressed={!value} onClick={() => onChange(false)} className="panel-choice">
          {no}
        </button>
      </div>
    </fieldset>
  );
}

export default function ProductForm({
  initial,
  collections,
}: {
  initial: ProductFormValues;
  collections: PanelCollection[];
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [isSaving, startSaving] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description);
  const [category, setCategory] = useState<ProductCategory | null>(initial.category);
  const [collection, setCollection] = useState<string | null>(initial.collection);
  const [inStock, setInStock] = useState(initial.inStock);
  const [isVisible, setIsVisible] = useState(initial.isVisible);
  const [isFeatured, setIsFeatured] = useState(initial.isFeatured);
  const [price, setPrice] = useState(initial.price === null ? '' : String(initial.price).replace('.', ','));
  const [photos, setPhotos] = useState<Photo[]>(
    initial.images.map((path) => ({ key: path, path, preview: resolveImagePath(path), status: 'ready' }))
  );
  const [removed, setRemoved] = useState<string[]>([]);

  const isNew = initial.id === null;
  const uploading = photos.some((p) => p.status === 'uploading');
  const groupOptions = collections.filter((c) => c.category === null || c.category === category);

  const updatePhoto = (key: string, patch: Partial<Photo>) =>
    setPhotos((list) => list.map((p) => (p.key === key ? { ...p, ...patch } : p)));

  const addFiles = (files: FileList | null) => {
    if (!files?.length) return;
    setError(null);
    const room = MAX_IMAGES - photos.length;
    const chosen = Array.from(files).slice(0, Math.max(0, room));
    if (files.length > room) setError(`Como mucho ${MAX_IMAGES} fotos por pieza.`);

    const supabase = createBrowserSupabase();
    for (const file of chosen) {
      const key = newKey();
      setPhotos((list) => [...list, { key, path: null, preview: URL.createObjectURL(file), status: 'uploading' }]);

      (async () => {
        try {
          const blob = await compressImage(file);
          const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
          const path = `productos/${key}.${ext}`;
          const { error } = await supabase.storage
            .from(PRODUCT_IMAGES_BUCKET)
            .upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false });
          if (error) throw error;
          updatePhoto(key, { path, status: 'ready' });
        } catch (err) {
          console.error('Error subiendo la foto:', err);
          updatePhoto(key, { status: 'error' });
        }
      })();
    }
  };

  const removePhoto = (photo: Photo) => {
    if (photo.path?.startsWith('productos/')) setRemoved((list) => [...list, photo.path!]);
    setPhotos((list) => list.filter((p) => p.key !== photo.key));
  };

  const makeMain = (photo: Photo) => setPhotos((list) => [photo, ...list.filter((p) => p.key !== photo.key)]);

  const submit = () => {
    setError(null);
    if (!category) return setError('Elige qué tipo de pieza es.');
    if (!name.trim()) return setError('Falta el nombre de la pieza.');
    if (uploading) return setError('Espera a que terminen de subir las fotos.');
    if (photos.some((p) => p.status === 'error')) return setError('Hay una foto que no se ha subido. Quítala.');
    const ready = photos.filter((p) => p.status === 'ready' && p.path).map((p) => p.path!);
    if (ready.length === 0) return setError('Añade al menos una foto.');

    const parsedPrice = price.trim() === '' ? null : Number(price.replace(',', '.').replace(/[^\d.]/g, ''));
    if (parsedPrice !== null && Number.isNaN(parsedPrice)) {
      return setError('El precio no es correcto. Escribe solo el número, por ejemplo 35.');
    }

    const input: SaveProductInput = {
      id: initial.id,
      name,
      description,
      category,
      collection,
      inStock,
      isVisible,
      isFeatured,
      price: parsedPrice,
      images: ready,
      removedImages: removed,
    };

    startSaving(async () => {
      const result = await saveProduct(input);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push(`/panel?guardada=${result.id}${isNew ? '&nueva=1' : ''}`);
      router.refresh();
    });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-12"
    >
      {/* Fotos */}
      <section aria-labelledby="fotos-title">
        <h2 id="fotos-title" className="panel-label">
          Fotos
        </h2>
        <p className="panel-hint">La primera es la que sale en el catálogo.</p>

        {photos.length > 0 && (
          <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
            {photos.map((photo, index) => (
              <li key={photo.key}>
                <div className="relative aspect-[4/5] bg-stone">
                  <div className="blend absolute inset-0">
                    {/* Vista previa: puede ser una foto recién elegida (blob:), por eso no next/image */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.preview}
                      alt={`Foto ${index + 1}`}
                      className={`h-full w-full object-cover ${photo.status === 'ready' ? '' : 'opacity-40'}`}
                    />
                  </div>
                  {photo.status !== 'ready' && (
                    <p className="absolute inset-x-2 bottom-2 bg-paper px-2 py-1 text-center text-small">
                      {photo.status === 'uploading' ? 'Subiendo…' : 'No se ha subido'}
                    </p>
                  )}
                </div>
                <p className="mt-2 text-small">{index === 0 ? 'Foto principal' : `Foto ${index + 1}`}</p>
                <div className="mt-1 flex flex-col items-start">
                  {index > 0 && photo.status === 'ready' && (
                    <button type="button" onClick={() => makeMain(photo)} className="min-h-11 text-body underline">
                      Poner la primera
                    </button>
                  )}
                  <button type="button" onClick={() => removePhoto(photo)} className="min-h-11 text-body underline">
                    Quitar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = '';
          }}
        />
        {photos.length < MAX_IMAGES && (
          <button type="button" onClick={() => fileInput.current?.click()} className="panel-btn-outline mt-5 w-full">
            {photos.length === 0 ? 'Añadir fotos' : 'Añadir más fotos'}
          </button>
        )}
      </section>

      {/* Categoría */}
      <div role="group" aria-labelledby="categoria-title">
        <h2 id="categoria-title" className="panel-label">
          ¿Qué es?
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {categoryCovers.map((cover) => (
            <button
              key={cover.category}
              type="button"
              aria-pressed={category === cover.category}
              onClick={() => {
                setCategory(cover.category);
                // El grupo depende de la categoría: si ya no encaja, se quita
                const fits = collections.some(
                  (c) => c.name === collection && (c.category === null || c.category === cover.category)
                );
                if (!fits) setCollection(null);
              }}
              className="panel-choice"
            >
              {cover.label}
            </button>
          ))}
        </div>
      </div>

      {/* Nombre y descripción */}
      <div className="space-y-8">
        <div>
          <label htmlFor="name" className="panel-label">
            Nombre
          </label>
          <p className="panel-hint">Corto, como en la web: «Tote Otoño», «Neceser Toile».</p>
          <input
            id="name"
            type="text"
            autoCapitalize="sentences"
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="panel-field mt-3"
          />
        </div>

        <div>
          <label htmlFor="description" className="panel-label">
            Descripción
          </label>
          <p className="panel-hint">La tela, el tamaño, el forro o lo que la hace especial.</p>
          <textarea
            id="description"
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="panel-field mt-3"
          />
        </div>

        {category && groupOptions.length > 0 && (
          <div>
            <label htmlFor="collection" className="panel-label">
              Grupo <span className="text-muted">(si tiene)</span>
            </label>
            <p className="panel-hint">Es el filtro de la página de la web, por ejemplo «Totes».</p>
            <select
              id="collection"
              value={collection ?? ''}
              onChange={(e) => setCollection(e.target.value || null)}
              className="panel-field mt-3"
            >
              <option value="">Ninguno</option>
              {groupOptions.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor="price" className="panel-label">
            Precio <span className="text-muted">(solo lo ves tú)</span>
          </label>
          <p className="panel-hint">No sale en la web. Te sirve de referencia al responder.</p>
          <div className="relative mt-3">
            <input
              id="price"
              type="text"
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value.replace(/[^\d.,]/g, ''))}
              className="panel-field pr-12"
            />
            <span aria-hidden="true" className="absolute right-4 top-1/2 -translate-y-1/2 text-body text-muted">
              €
            </span>
          </div>
        </div>
      </div>

      {/* Estado */}
      <div className="space-y-8">
        <YesNo label="¿Se puede encargar?" value={inStock} onChange={setInStock} yes="Sí, disponible" no="No, agotada" />
        <YesNo
          label="¿Se ve en la web?"
          hint="Si la ocultas no se borra: puedes volver a enseñarla cuando quieras."
          value={isVisible}
          onChange={setIsVisible}
          yes="Sí, que se vea"
          no="No, ocultarla"
        />
        <YesNo
          label="¿Sale de las primeras en la portada?"
          hint="Salen las primeras al entrar en la web. Si marcas más de 10, solo salen las 10 más nuevas."
          value={isFeatured}
          onChange={setIsFeatured}
          yes="Sí"
          no="No"
        />
      </div>

      {/* Guardar: siempre a mano, pegado abajo */}
      <div className="sticky bottom-0 -mx-5 bg-paper px-5 pb-5 pt-4">
        {error && (
          <p role="alert" className="mb-3 text-body">
            {error}
          </p>
        )}
        {uploading && !error && (
          <p role="status" className="mb-3 text-body">
            Esperando a que terminen de subir las fotos…
          </p>
        )}
        <button type="submit" disabled={isSaving} className="panel-btn w-full">
          {isSaving ? 'Guardando…' : isNew ? 'Publicar pieza' : 'Guardar cambios'}
        </button>
      </div>
    </form>
  );
}
