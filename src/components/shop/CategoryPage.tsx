import CategoryProducts from '@/components/shop/CategoryProducts';
import Footer from '@/components/layout/Footer';
import { getProductsByCategory } from '@/lib/catalog';
import type { ProductCategory } from '@/types';

interface CategoryPageProps {
  category: ProductCategory;
  title: string;
}

// Página de categoría: la barra (título, filtros, recuento, tamaño) y la rejilla. Mismo formato en todas.
// Sin texto de introducción: la descripción de cada categoría va en sus metadatos (ver app/catalogue/<cat>/page.tsx).
export default async function CategoryPage({ category, title }: CategoryPageProps) {
  const categoryProducts = await getProductsByCategory(category);

  return (
    <>
      <main className="pt-6 md:pt-10">
        <CategoryProducts title={title} products={categoryProducts} />
      </main>
      <Footer />
    </>
  );
}
