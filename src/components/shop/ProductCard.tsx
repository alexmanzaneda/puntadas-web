import Image from 'next/image';
import Link from 'next/link';
import { categoryCovers } from '@/lib/categories';
import type { PublicProduct } from '@/types';

interface ProductCardProps {
  product: PublicProduct;
  imageIndex?: number;
  // Tamaño con el que se muestra (para que next/image sirva la resolución justa)
  sizes?: string;
  priority?: boolean;
  // En las páginas de categoría la etiqueta sobra
  showCategory?: boolean;
}

// Ficha de pieza: foto y nombre dentro del mismo panel de piedra (estilos en .product-card, globals.css).
// Todas las fichas de una fila miden lo mismo aunque el nombre ocupe dos líneas. Sin precio.
export default function ProductCard({
  product,
  imageIndex = 0,
  sizes = '(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw',
  priority = false,
  showCategory = true,
}: ProductCardProps) {
  const categoryLabel = categoryCovers.find((c) => c.category === product.category)?.label ?? product.category;

  return (
    <Link href={`/product/${product.id}`} className="product-card flex h-full flex-col">
      <div className="relative aspect-[4/5] overflow-hidden">
        <div className="product-card-img blend absolute inset-0">
          <Image
            src={product.images[imageIndex] ?? product.images[0]}
            alt={product.name}
            fill
            priority={priority}
            sizes={sizes}
            className="object-cover"
          />
        </div>
        {!product.inStock && <span className="text-small absolute left-3 top-3 bg-paper px-2 py-1">Agotado</span>}
      </div>
      <div className="flex-1 px-4 pb-5 pt-3 md:px-5 md:pb-6">
        <h3 className="font-display text-lead">
          <span className="link-line">{product.name}</span>
        </h3>
        {showCategory && <p className="product-card-meta mt-1 text-small text-muted">{categoryLabel}</p>}
      </div>
    </Link>
  );
}
