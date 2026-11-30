'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { baseProductId, requireAdmin } from '@/lib/panel';
import { PRODUCT_IMAGES_BUCKET } from '@/lib/images';
import { CATALOG_TAG } from '@/lib/supabase';
import { createAuthClient } from '@/lib/supabase-auth';
import type { ProductCategory } from '@/types';

const CATEGORIES: ProductCategory[] = ['Bolso', 'Neceser', 'Correa', 'Accesorio'];
const MAX_IMAGES = 10;
// Imágenes antiguas del repo o subidas desde el panel al bucket
const IMAGE_PATH = /^(\/images\/[\w\-./]+|productos\/[\w\-]+\.(webp|jpe?g|png))$/;

export interface SaveProductInput {
  id: string | null; // null = pieza nueva
  name: string;
  description: string;
  category: ProductCategory;
  collection: string | null;
  inStock: boolean;
  isVisible: boolean;
  isFeatured: boolean;
  price: number | null;
  images: string[]; // rutas en orden; la primera es la principal
  removedImages: string[]; // fotos del bucket que se han quitado (se borran del almacenamiento)
}

export type SaveProductResult = { ok: true; id: string } | { ok: false; error: string };

// Guarda una pieza (nueva o existente) y publica el cambio en la web al momento
export async function saveProduct(input: SaveProductInput): Promise<SaveProductResult> {
  const { supabase } = await requireAdmin();

  // Comprobaciones (los mensajes los lee la propietaria: lenguaje llano)
  const name = input.name?.trim() ?? '';
  if (!name) return { ok: false, error: 'Falta el nombre de la pieza.' };
  if (name.length > 80) return { ok: false, error: 'El nombre es demasiado largo (máximo 80 letras).' };
  if (!CATEGORIES.includes(input.category)) return { ok: false, error: 'Elige qué tipo de pieza es.' };
  if (input.images.length === 0) return { ok: false, error: 'Añade al menos una foto.' };
  if (input.images.length > MAX_IMAGES) return { ok: false, error: `Como mucho ${MAX_IMAGES} fotos por pieza.` };
  if (!input.images.every((path) => IMAGE_PATH.test(path))) {
    return { ok: false, error: 'Alguna foto no se ha subido bien. Quítala y vuelve a añadirla.' };
  }
  if (input.price !== null && (!Number.isFinite(input.price) || input.price < 0 || input.price > 99999)) {
    return { ok: false, error: 'El precio no es correcto. Escribe solo el número, por ejemplo 35.' };
  }

  const isNew = input.id === null;
  let id = input.id;

  // Pieza nueva: id a partir de la categoría y el nombre, sin repetir uno que ya exista
  if (isNew) {
    const base = baseProductId(input.category, name);
    const { data: taken, error } = await supabase.from('products').select('id').like('id', `${base}%`);
    if (error) return { ok: false, error: 'No se ha podido guardar. Inténtalo otra vez en un momento.' };
    const takenIds = new Set((taken ?? []).map((row) => row.id as string));
    id = base;
    for (let n = 2; takenIds.has(id); n++) id = `${base}-${n}`;
  }

  const { error } = await supabase.rpc('admin_save_product', {
    p_id: id,
    p_is_new: isNew,
    p_name: name,
    p_description: input.description?.trim() ?? '',
    p_category: input.category,
    p_collection: input.collection || null,
    p_in_stock: input.inStock,
    p_is_visible: input.isVisible,
    p_is_featured: input.isFeatured,
    p_price: input.price,
    p_images: input.images,
  });

  if (error) {
    console.error('admin_save_product:', error);
    return { ok: false, error: 'No se ha podido guardar. Inténtalo otra vez en un momento.' };
  }

  // Fotos quitadas: se borran del almacenamiento (solo las del bucket y que ya no se usan)
  const toRemove = input.removedImages.filter(
    (path) => path.startsWith('productos/') && !input.images.includes(path)
  );
  if (toRemove.length > 0) {
    const { error: removeError } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(toRemove);
    if (removeError) console.error('No se han podido borrar fotos antiguas:', removeError);
  }

  // Publicar: la web vuelve a leer el catálogo en la siguiente visita
  revalidateTag(CATALOG_TAG);
  revalidatePath('/', 'layout');

  return { ok: true, id: id! };
}

export async function signOut() {
  const supabase = await createAuthClient();
  await supabase.auth.signOut();
  redirect('/panel/entrar');
}
