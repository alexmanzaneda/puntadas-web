import Link from 'next/link';
import { notFound } from 'next/navigation';
import ProductForm from '@/components/panel/ProductForm';
import { requireAdmin, type PanelCollection, type PanelProduct } from '@/lib/panel';

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  const { id } = await params;
  const { supabase } = await requireAdmin();

  const [{ data: product }, { data: collections }] = await Promise.all([
    supabase
      .from('products')
      .select(
        'id, name, description, category, collection, in_stock, is_visible, is_featured, product_images(path, position), product_private(price)'
      )
      .eq('id', id)
      .maybeSingle<PanelProduct>(),
    supabase.from('collections').select('name, category').order('sort_order'),
  ]);

  if (!product) notFound();

  // product_private llega como objeto (relación uno a uno) o como lista, según la versión de PostgREST
  const priv = Array.isArray(product.product_private) ? product.product_private[0] : product.product_private;
  const images = [...product.product_images].sort((a, b) => a.position - b.position).map((img) => img.path);

  return (
    <main className="pt-6">
      <div className="flex items-center justify-between gap-4">
        <Link href="/panel" className="link-line text-body">
          ← Tus piezas
        </Link>
        {product.is_visible && (
          <a href={`/product/${product.id}`} target="_blank" rel="noopener noreferrer" className="link-line text-body">
            Verla en la web
          </a>
        )}
      </div>
      <h1 className="mt-6 panel-title">{product.name}</h1>
      <div className="mt-8">
        <ProductForm
          collections={(collections ?? []) as PanelCollection[]}
          initial={{
            id: product.id,
            name: product.name,
            description: product.description,
            category: product.category,
            collection: product.collection,
            inStock: product.in_stock,
            isVisible: product.is_visible,
            isFeatured: product.is_featured,
            price: priv?.price ?? null,
            images,
          }}
        />
      </div>
    </main>
  );
}
