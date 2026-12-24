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
  referrer: 'no-referrer', // el enlace es personal: no se manda a otras webs
  openGraph: { title: 'Tu reseña | Puntadas', description: 'Cuéntanos qué tal con Puntadas.' },
};

export const dynamic = 'force-dynamic';

// true = se puede escribir; false = ya se usó; null = el enlace no existe
async function isInviteOpen(token: string): Promise<boolean | null> {
  if (!REVIEW_TOKEN.test(token)) return null;
  const { data, error } = await getUncachedClient().rpc('is_review_invite_open', { p_token: token });
  if (error) throw new Error(`Supabase (enlace de reseña): ${error.message}`);
  return data;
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

  let isOpen: boolean | null;
  try {
    isOpen = await isInviteOpen(token);
  } catch (error) {
    console.error(error);
    return (
      <Notice title="Ahora mismo no podemos abrir esta página">
        <p>Espera unos minutos y vuelve a entrar desde el mismo enlace.</p>
      </Notice>
    );
  }

  if (isOpen === null) {
    return (
      <Notice title="Este enlace no funciona">
        <p>Puede que no se haya copiado entero. Escríbenos y te mandamos otro.</p>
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

  if (!isOpen) {
    return (
      <Notice title="Ya tenemos tu reseña">
        <p>Gracias por escribirla. Si quieres cambiar algo o que la quitemos, dínoslo por WhatsApp.</p>
        <a
          href={whatsappLink('Hola, quiero cambiar algo de mi reseña.')}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-outline mt-8 w-full sm:w-auto"
        >
          Escribir por WhatsApp
        </a>
      </Notice>
    );
  }

  // Las telas del taller: la reseña es de la marca, no de una pieza concreta
  const photo = (
    <Image
      src="/images/home/telas.webp"
      alt="Telas dobladas en el taller: vichy, flores y cuadros"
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
