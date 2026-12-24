import Image from 'next/image';
import Link from 'next/link';
import PanelTabs from '@/components/panel/PanelTabs';
import { categoryCovers } from '@/lib/categories';
import { resolveImagePath } from '@/lib/images';
import { requireAdmin, type PanelProductRow } from '@/lib/panel';
import type { ProductCategory } from '@/types';
import { signOut } from './actions';

interface PanelHomeProps {
  searchParams: Promise<{ categoria?: string; guardada?: string; nueva?: string }>;
}

// Estado de la pieza en palabras (lo que importa a la propietaria)
function statusLine(product: PanelProductRow, categoryLabel: string): string {
  const parts = [categoryLabel];
  if (!product.in_stock) parts.push('Agotada');
  if (!product.is_visible) parts.push('No se ve en la web');
  if (product.is_featured) parts.push('De las primeras en la portada');
  return parts.join(' · ');
}

// "Tus piezas": añadir una nueva (lo más frecuente) y la lista para tocar y editar
export default async function PanelHome({ searchParams }: PanelHomeProps) {
  const { supabase } = await requireAdmin();
  const { categoria, guardada, nueva } = await searchParams;

  const selected = categoryCovers.find((c) => c.category === categoria)?.category ?? null;

  let query = supabase
    .from('products')
    .select('id, name, category, in_stock, is_visible, is_featured, product_images(path, position)')
    .order('sort_order')
    .order('id');
  if (selected) query = query.eq('category', selected);
  // Sin el recuento de reseñas (por ejemplo, si falla) la lista de piezas funciona igual
  const [{ data, error }, { count: pendingReviews }] = await Promise.all([
    query,
    supabase.from('reviews').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
  ]);
  const products = (data ?? []) as PanelProductRow[];

  const saved = guardada ? products.find((p) => p.id === guardada) : undefined;
  const labelOf = (category: ProductCategory) =>
    categoryCovers.find((c) => c.category === category)?.label ?? category;

  return (
    <main className="pt-4">
      <PanelTabs active="piezas" pending={pendingReviews ?? 0} />

      {/* Confirmación después de guardar */}
      {guardada && (
        <div role="status" className="mb-8 bg-sand p-5">
          <p className="text-body">
            {nueva ? 'Pieza publicada.' : 'Cambios guardados.'}{' '}
            {saved?.is_visible === false ? 'Está oculta: no se ve en la web.' : 'Ya se ve en la web.'}
          </p>
          {saved?.is_visible !== false && (
            <a
              href={`/product/${guardada}`}
              target="_blank"
              rel="noopener noreferrer"
              className="link-line mt-3 inline-block text-body"
            >
              Verla en la web
            </a>
          )}
        </div>
      )}

      <h1 className="panel-title">Tus piezas</h1>

      <Link href="/panel/nueva" className="panel-btn mt-6 w-full">
        Añadir una pieza
      </Link>

      {/* Filtro por categoría: una fila que se desliza de lado */}
      <nav aria-label="Filtrar por categoría" className="-mx-5 mt-10 overflow-x-auto px-5">
        <ul className="flex gap-2 whitespace-nowrap">
          {[{ category: null as ProductCategory | null, label: 'Todas' }, ...categoryCovers].map((option) => {
            const active = option.category === selected;
            return (
              <li key={option.label}>
                <Link
                  href={option.category ? `/panel?categoria=${option.category}` : '/panel'}
                  aria-pressed={active}
                  aria-current={active ? 'page' : undefined}
                  className="panel-choice min-h-12 px-5"
                >
                  {option.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {error ? (
        <p role="alert" className="mt-8 text-body">
          No se han podido cargar tus piezas. Comprueba que tienes internet y{' '}
          <Link href="/panel" className="link-line">
            vuelve a probar
          </Link>
          .
        </p>
      ) : products.length === 0 ? (
        <p className="mt-8 text-body">
          {selected ? `Todavía no hay ${labelOf(selected).toLowerCase()}.` : 'Todavía no hay piezas.'} Pulsa «Añadir
          una pieza» para subir la primera.
        </p>
      ) : (
        <>
          <p className="mt-6 text-body text-muted">
            {products.length} {products.length === 1 ? 'pieza' : 'piezas'}. Toca una para cambiarla.
          </p>
          <ul className="mt-4 space-y-2">
            {products.map((product) => {
              const cover = [...product.product_images].sort((a, b) => a.position - b.position)[0];
              return (
                <li key={product.id}>
                  <Link href={`/panel/pieza/${product.id}`} className="flex items-center gap-4 bg-stone p-3 pr-4">
                    <div className="relative h-[90px] w-[72px] shrink-0 bg-stone">
                      {cover && (
                        <div className="blend absolute inset-0">
                          <Image
                            src={resolveImagePath(cover.path)}
                            alt=""
                            fill
                            sizes="72px"
                            className={`object-cover ${product.is_visible ? '' : 'opacity-50'}`}
                          />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-lead leading-tight">{product.name}</p>
                      <p className="mt-1 text-small text-muted">{statusLine(product, labelOf(product.category))}</p>
                    </div>
                    <span aria-hidden="true" className="text-body">
                      →
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <form action={signOut} className="mt-16">
        <button type="submit" className="link-line text-body">
          Salir del panel
        </button>
      </form>
    </main>
  );
}
