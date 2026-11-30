import Link from 'next/link';
import ProductForm from '@/components/panel/ProductForm';
import { requireAdmin, type PanelCollection } from '@/lib/panel';

export default async function NewProductPage() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from('collections').select('name, category').order('sort_order');

  return (
    <main className="pt-6">
      <Link href="/panel" className="link-line text-body">
        ← Tus piezas
      </Link>
      <h1 className="mt-6 panel-title">Nueva pieza</h1>
      <div className="mt-8">
        <ProductForm
          collections={(data ?? []) as PanelCollection[]}
          initial={{
            id: null,
            name: '',
            description: '',
            category: null,
            collection: null,
            inStock: true,
            isVisible: true,
            isFeatured: false,
            price: null,
            images: [],
          }}
        />
      </div>
    </main>
  );
}
