import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Footer from '@/components/layout/Footer';
import ImageGallery from '@/components/shop/ImageGallery';
import OrderButton from '@/components/shop/OrderButton';
import ProductCard from '@/components/shop/ProductCard';
import ShareButton from '@/components/shop/ShareButton';
import Accordion from '@/components/ui/Accordion';
import { getProductById, getProducts, getProductsByCategory } from '@/lib/catalog';
import { categoryCovers, getCategoryRoute } from '@/lib/categories';
import { whatsappLink } from '@/lib/constants';

interface ProductPageProps {
  params: Promise<{
    id: string;
  }>;
}

// Todas las fichas se generan al compilar; las piezas nuevas, en su primera visita
export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((product) => ({ id: product.id }));
}

// Metadatos por producto para buscadores y vista previa al compartir. Sin precio: es bajo consulta.
export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await getProductById(id);

  if (!product) {
    return { title: 'Pieza no encontrada | Puntadas' };
  }

  const title = `${product.name} | Puntadas`;
  const description =
    product.description.length > 155
      ? `${product.description.slice(0, 152).trimEnd()}…`
      : product.description;
  const url = `/product/${product.id}`;
  const images = product.images.slice(0, 1).map((src) => ({ url: src, alt: product.name }));

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      locale: 'es_ES',
      siteName: 'puntadasbcn',
      url,
      title,
      description,
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: images.map((image) => image.url),
    },
  };
}

// Información común a todas las piezas (sale de las preguntas frecuentes)
const details = [
  {
    title: 'Hecha por encargo',
    content:
      'Cada pieza se confecciona desde la tela cuando la pides: se corta, se cose, se forra y se remata a mano. No hay dos iguales.',
  },
  {
    title: 'Personalización',
    content:
      'Puedes cambiar colores, telas o tamaño, y añadir iniciales, un nombre o un mensaje. Lo hablamos por WhatsApp y te enseñamos opciones antes de empezar.',
  },
  {
    title: 'Plazo y envío',
    content:
      'El plazo mínimo es de una semana, según la pieza y lo que personalices. Después, el envío a la península tarda de 2 a 5 días laborables.',
  },
  {
    title: 'Pago',
    content: 'Bizum, transferencia o PayPal. Lo acordamos contigo una vez confirmado el encargo.',
  },
];

// Escalonado de la entrada de la información (.info-enter, ver globals.css)
const delay = (ms: number) => ({ '--delay': `${ms}ms` }) as React.CSSProperties;

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  const product = await getProductById(id);

  if (!product) {
    notFound();
  }

  const relatedProducts = (await getProductsByCategory(product.category))
    .filter((p) => p.id !== product.id)
    .slice(0, 4);
  const categoryLabel = categoryCovers.find((c) => c.category === product.category)?.label ?? product.category;
  const orderMessage = `Hola, me interesa la pieza «${product.name}» de Puntadas: https://puntadasbcn.com/product/${product.id}`;
  const orderHref = whatsappLink(orderMessage);

  return (
    <>
      <main>
        {/* Dos composiciones: con `split:` (tablet en horizontal y escritorio), fotos a la izquierda e
            información fija a la derecha. En móvil y tablet en vertical, la foto arriba y la información debajo;
            en la tablet, en dos columnas: nombre y descripción a la izquierda, encargar y detalles a la derecha */}
        <div className="grid gap-10 split:grid-cols-12 split:gap-x-8 split:px-gutter split:pt-6">
          {/* Fotos */}
          <div className="split:col-span-7">
            <ImageGallery images={product.images} alt={product.name} />
          </div>

          {/* Información: con `split:`, se queda fija mientras pasan las fotos */}
          <div className="px-gutter split:col-span-5 split:px-0">
            <div className="md:grid md:grid-cols-2 md:gap-x-10 split:sticky split:top-28 split:block split:pl-6 split:lg:pl-12">
              {/* Entrada en tres tiempos: ruta y nombre, disponibilidad y descripción, bloque de encargar */}
              <nav aria-label="Ruta" className="info-enter text-small text-muted md:col-span-2">
                <Link href="/" className="link-line">
                  Inicio
                </Link>
                <span className="mx-2" aria-hidden="true">
                  /
                </span>
                <Link href={getCategoryRoute(product.category)} className="link-line">
                  {categoryLabel}
                </Link>
              </nav>

              <div>
                <div className="info-enter mt-6 flex items-start justify-between gap-6">
                  <h1 className="text-head">{product.name}</h1>
                  {/* Caja de una línea del título (text-head, interlineado 1.08): el icono queda centrado
                      en la primera línea aunque el nombre ocupe dos, sin añadir alto */}
                  <div className="flex h-[1.08em] shrink-0 items-center text-head">
                    <ShareButton productName={product.name} productId={product.id} />
                  </div>
                </div>
                <p className="info-enter mt-4 text-small text-muted" style={delay(80)}>
                  {product.inStock ? 'Disponible por encargo' : 'Agotado'}
                </p>

                <p className="info-enter mt-8 max-w-[46ch] text-body" style={delay(80)}>
                  {product.description}
                </p>
              </div>

              {/* En la tablet en vertical, columna derecha: arranca a la altura del nombre */}
              <div className="mt-6 split:mt-10">
                <div className="flex flex-col gap-5">
                  {/* En el móvil el botón va fijo abajo: su contenedor no se anima (ver .info-enter) */}
                  <div className="md:info-enter" style={delay(160)}>
                    <OrderButton href={orderHref} hideFromId="relacionados" />
                  </div>
                  <p className="info-enter text-small text-muted" style={delay(160)}>
                    Precio bajo consulta. Te respondemos con el precio y el plazo.
                  </p>
                  <Link href="/contacto" className="info-enter link-line self-start text-small" style={delay(160)}>
                    Hacer una pregunta
                  </Link>
                </div>

                <div className="info-enter mt-12" style={delay(160)}>
                  <Accordion items={details} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {relatedProducts.length > 0 && (
          <section id="relacionados" className="pt-section" aria-labelledby="relacionados-title">
            <div className="flex items-end justify-between gap-6 px-gutter">
              <h2 id="relacionados-title" className="text-head">
                Más {categoryLabel.toLowerCase()}
              </h2>
              <Link href={getCategoryRoute(product.category)} className="link-line shrink-0 text-small">
                Ver todo
              </Link>
            </div>
            <ul className="mt-10 grid grid-cols-2 gap-5 px-gutter md:mt-14 md:grid-cols-4">
              {relatedProducts.map((related) => (
                <li key={related.id}>
                  <ProductCard product={related} showCategory={false} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
