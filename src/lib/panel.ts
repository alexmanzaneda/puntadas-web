import { redirect } from 'next/navigation';
import { createAuthClient } from '@/lib/supabase-auth';
import type { ProductCategory } from '@/types';

// Ayudantes del panel de la propietaria (solo servidor)

// Cada página y cada acción del panel empieza por aquí: sin sesión → entrar; sin permiso → aviso.
export async function requireAdmin() {
  const supabase = await createAuthClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/panel/entrar');

  const { data: isAdmin } = await supabase.rpc('is_admin');
  if (!isAdmin) redirect('/panel/sin-permiso');

  return { supabase, user };
}

// Prefijo del id según la categoría (convención de CLAUDE.md: bolso-…, neceser-…)
const ID_PREFIX: Record<ProductCategory, string> = {
  Bolso: 'bolso',
  Neceser: 'neceser',
  Correa: 'correa',
  Accesorio: 'accesorio',
};

// "Tote Otoño" en Bolso → "bolso-tote-otono". Sin tildes ni eñes para que la URL sea limpia.
export function baseProductId(category: ProductCategory, name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50)
    .replace(/-+$/g, '');
  return `${ID_PREFIX[category]}-${slug || 'pieza'}`;
}

// Fila de la lista "Tus piezas"
export interface PanelProductRow {
  id: string;
  name: string;
  category: ProductCategory;
  in_stock: boolean;
  is_visible: boolean;
  is_featured: boolean;
  product_images: { path: string; position: number }[];
}

// Pieza completa para editar
export interface PanelProduct extends PanelProductRow {
  description: string;
  collection: string | null;
  product_private: { price: number | null } | { price: number | null }[] | null;
}

export interface PanelCollection {
  name: string;
  category: ProductCategory | null;
}
