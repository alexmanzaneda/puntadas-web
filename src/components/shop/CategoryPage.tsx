import Image from 'next/image';
import CategoryProducts from '@/components/shop/CategoryProducts';
import Footer from '@/components/layout/Footer';
import { getProductsByCategory } from '@/lib/catalog';
import type { ProductCategory } from '@/types';

interface CategoryPageProps {
  category: ProductCategory;
  title: string;
  // Foto panorámica opcional encima de la rejilla (p. ej. el colgador de correas)
  banner?: { src: string; alt: string; width: number; height: number };
}

// Página de categoría: foto panorámica opcional y, debajo, la barra (título, filtros, recuento, tamaño) y la rejilla.
// Sin texto de introducción: la descripción de cada categoría va en sus metadatos (ver app/catalogue/<cat>/page.tsx).
export default async function CategoryPage({ category, title, banner }: CategoryPageProps) {
  const categoryProducts = await getProductsByCategory(category);

  return (
    <>
      <main className="pt-6 md:pt-10">
        {banner && (
          <div className="mx-auto mb-6 max-w-[1440px] px-gutter md:mb-10" data-reveal>
            <div className="group relative aspect-[2/1] overflow-hidden bg-stone md:aspect-[3/1]">
              <Image
                src={banner.src}
                alt={banner.alt}
                fill
                priority
                sizes="(min-width: 1440px) 1440px, 100vw"
                className="img-zoom object-cover"
              />
            </div>
          </div>
        )}

        <CategoryProducts title={title} products={categoryProducts} />
      </main>
      <Footer />
    </>
  );
}
