import type { Metadata } from 'next';
import Image from 'next/image';
import Footer from '@/components/layout/Footer';
import ReviewForm from '@/components/reviews/ReviewForm';
import { whatsappLink } from '@/lib/constants';
import { REVIEW_TOKEN } from '@/lib/reviews';
import { getUncachedClient } from '@/lib/supabase';

// Página privada: solo se llega con el enlace que mandamos por WhatsApp. Fuera del menú, del sitemap y de Google.
export const metadata: Metadata = {
  title: 'Tu reseña | Puntadas',
  description: 'Cuéntanos qué tal con Puntadas.',
  robots: { index: false, follow: false },
  referrer: 'no-referrer', // el enlace es solo para clientes: no se manda a otras webs
  openGraph: { title: 'Tu reseña | Puntadas', description: 'Cuéntanos qué tal con Puntadas.' },
};

export const dynamic = 'force-dynamic';

async function isReviewLink(token: string): Promise<boolean> {
  if (!REVIEW_TOKEN.test(token)) return false;
  const { data, error } = await getUncachedClient().rpc('is_review_link', { p_token: token });
  if (error) throw new Error(`Supabase (enlace de reseñas): ${error.message}`);
  return data === true;
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <main className="px-gutter pt-10 md:pt-16">
        <h1 className="text-head">{title}</h1>
        <div className="mt-6 max-w-[46ch] text-body">{children}</div>
      </main>
      <Footer />
    </>
  );
}

export default async function ReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  let isValid: boolean;
  try {
    isValid = await isReviewLink(token);
  } catch (error) {
    console.error(error);
    return (
      <Notice title="Ahora mismo no podemos abrir esta página">
        <p>Espera unos minutos y vuelve a entrar desde el mismo enlace.</p>
      </Notice>
    );
  }

  if (!isValid) {
    return (
      <Notice title="Este enlace no funciona">
        <p>Puede que no se haya copiado entero o que lo hayamos cambiado. Escríbenos y te mandamos el bueno.</p>
        <a
          href={whatsappLink('Hola, el enlace para dejar mi reseña no me funciona.')}
          target="_blank"
          rel="noopener noreferrer"
          className="btn mt-8 w-full sm:w-auto"
        >
          Escribir por WhatsApp
        </a>
      </Notice>
    );
  }

  // Foto real de una pieza en uso (la misma que en contacto): da idea de la foto que puede mandar el cliente
  const photo = (
    <Image
      src="/images/contacto/capazo-playa.webp"
      alt="Capazo de Puntadas con volante de vichy, en la arena frente al mar"
      fill
      priority
      sizes="(min-width: 1024px) 40vw, 96px"
      className="object-cover"
    />
  );

  return (
    <>
      <main className="px-gutter pt-8 md:pt-14 lg:grid lg:grid-cols-12 lg:gap-x-8">
        {/* En escritorio, la foto grande y fija a la izquierda; en móvil va pequeña junto al título */}
        <div className="hidden lg:col-span-5 lg:block">
          <div className="sticky top-[calc(var(--header)+2.5rem)] h-[calc(100svh-var(--header)-5rem)] max-h-[44rem] bg-stone">
            {photo}
          </div>
        </div>
        <div className="mx-auto w-full max-w-xl lg:col-span-6 lg:col-start-7 lg:mx-0">
          <ReviewForm
            token={token}
            thumbnail={<div className="relative aspect-[4/5] w-24 shrink-0 bg-stone lg:hidden">{photo}</div>}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
