import { cache } from 'react';
import { products } from '@/data/products';
import { resolveImagePath } from '@/lib/images';
import { getCatalogClient } from '@/lib/supabase';
import type { ProductCategory, ProductType, PublicProduct } from '@/types';

// Única puerta de entrada al catálogo. Las páginas nunca importan src/data/products.ts ni Supabase directamente.
// Usar solo desde componentes de servidor; a los de cliente se les pasan los datos ya filtrados.
//
// Origen de los datos (variable de entorno CATALOG_SOURCE):
//   'local'    (por defecto) → src/data/products.ts
//   'supabase'               → vista `catalog` de Supabase
// Cuando Supabase esté activo en producción y estable, se borra la rama local y products.ts.
const SOURCE = process.env.CATALOG_SOURCE === 'supabase' ? 'supabase' : 'local';

// Destacadas: hasta diez abren la espiral de la portada, las piezas más nuevas primero (por fecha de
// creación, no de cuando se marcan). Con diez marcadas, la espiral entera es a mano (ver getHeroProducts)
const FEATURED_LIMIT = 10;

// ---------------------------------------------------------------------------
// Local (src/data/products.ts)
// ---------------------------------------------------------------------------

// Novedades mientras el catálogo sea local. En Supabase es la columna is_featured.
// scripts/generate-seed.mjs lee esta lista para marcar is_featured en la seed.
const NEW_ARRIVAL_IDS = [
  'bolso-tote-pana-blanca',
  'neceser-toile-rojo',
  'accesorio-funda-tablet-vichy',
  'correa-pack-vichy-fucsia',
];

// El precio es dato interno: se quita aquí para que nunca llegue al HTML ni al JavaScript del navegador
function localToPublic({ price: _price, ...product }: (typeof products)[number]): PublicProduct {
  return product;
}

const local = {
  all: async () => products.map(localToPublic),
  byCategory: async (category: ProductCategory) =>
    products.filter((p) => p.category === category).map(localToPublic),
  byId: async (id: string) => {
    const product = products.find((p) => p.id === id);
    return product ? localToPublic(product) : null;
  },
  featured: async () =>
    NEW_ARRIVAL_IDS.map((id) => products.find((p) => p.id === id))
      .filter((p): p is (typeof products)[number] => Boolean(p))
      .map(localToPublic),
};

// ---------------------------------------------------------------------------
// Supabase (vista public.catalog: solo piezas visibles, sin precio)
// ---------------------------------------------------------------------------

interface CatalogRow {
  id: string;
  name: string;
  description: string;
  category: ProductCategory;
  collection: ProductType | null;
  in_stock: boolean;
  images: string[];
}

const COLUMNS = 'id, name, description, category, collection, in_stock, images';

function rowToPublic(row: CatalogRow): PublicProduct {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    category: row.category,
    type: row.collection ?? undefined,
    inStock: row.in_stock,
    images: row.images.map(resolveImagePath),
  };
}

// Si Supabase falla se lanza el error: así Next conserva la última versión buena de la página
// en lugar de publicar un catálogo vacío.
function unwrap<T>(result: { data: T | null; error: { message: string } | null }, what: string): T {
  if (result.error) throw new Error(`Supabase (${what}): ${result.error.message}`);
  return result.data as T;
}

const remote = {
  all: async () => {
    const result = await getCatalogClient().from('catalog').select(COLUMNS).order('sort_order').order('id');
    return unwrap<CatalogRow[]>(result, 'productos').map(rowToPublic);
  },
  byCategory: async (category: ProductCategory) => {
    const result = await getCatalogClient()
      .from('catalog')
      .select(COLUMNS)
      .eq('category', category)
      .order('sort_order')
      .order('id');
    return unwrap<CatalogRow[]>(result, `categoría ${category}`).map(rowToPublic);
  },
  byId: async (id: string) => {
    const result = await getCatalogClient().from('catalog').select(COLUMNS).eq('id', id).maybeSingle();
    const row = unwrap<CatalogRow | null>(result, `pieza ${id}`);
    return row ? rowToPublic(row) : null;
  },
  // Las destacadas más recientes primero
  featured: async () => {
    const result = await getCatalogClient()
      .from('catalog')
      .select(COLUMNS)
      .eq('is_featured', true)
      .order('created_at', { ascending: false })
      .order('sort_order')
      .limit(FEATURED_LIMIT);
    return unwrap<CatalogRow[]>(result, 'novedades').map(rowToPublic);
  },
};

const source = SOURCE === 'supabase' ? remote : local;

// cache(): dentro de una misma petición, generateMetadata y la página comparten la consulta
export const getProducts = cache((): Promise<PublicProduct[]> => source.all());

export const getProductsByCategory = cache(
  (category: ProductCategory): Promise<PublicProduct[]> => source.byCategory(category)
);

export const getProductById = cache((id: string): Promise<PublicProduct | null> => source.byId(id));

export const getFeaturedProducts = cache(
  async (): Promise<PublicProduct[]> => (await source.featured()).slice(0, FEATURED_LIMIT)
);

// Piezas del carrusel de la portada: primero las destacadas, en su orden, y después se completa
// hasta `limit` tomando una pieza de cada categoría por turnos, para que se vea de todo.
export const getHeroProducts = cache(async (limit = 10): Promise<PublicProduct[]> => {
  const [featured, all] = await Promise.all([getFeaturedProducts(), getProducts()]);
  const picked = featured.filter((p) => p.images.length > 0);
  const taken = new Set(picked.map((p) => p.id));

  // Resto del catálogo agrupado por categoría, conservando su orden
  const queues = new Map<string, PublicProduct[]>();
  for (const product of all) {
    if (taken.has(product.id) || product.images.length === 0) continue;
    const queue = queues.get(product.category) ?? [];
    queue.push(product);
    queues.set(product.category, queue);
  }

  while (picked.length < limit && [...queues.values()].some((q) => q.length > 0)) {
    for (const queue of queues.values()) {
      const next = queue.shift();
      if (next && picked.length < limit) picked.push(next);
    }
  }
  return picked;
});
