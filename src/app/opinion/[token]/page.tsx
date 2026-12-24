import type { Metadata } from 'next';
import Image from 'next/image';
import Footer from '@/components/layout/Footer';
import ReviewForm from '@/components/reviews/ReviewForm';
import { whatsappLink } from '@/lib/constants';
import { resolveImagePath } from '@/lib/images';
import { REVIEW_TOKEN } from '@/lib/reviews';
import { getUncachedClient } from '@/lib/supabase';

// Página privada: solo se llega con el enlace que mandamos por WhatsApp. Fuera del menú, del sitemap y de Google.
export const metadata: Metadata = {
  title: 'Tu reseña | Puntadas',
  description: 'Cuéntanos qué te ha parecido tu pieza.',
  robots: { index: false, follow: false },
  referrer: 'no-referrer', // el enlace es personal: no se manda a otras webs
  openGraph: { title: 'Tu reseña | Puntadas', description: 'Cuéntanos qué te ha parecido tu pieza.' },
};

export const dynamic = 'force-dynamic';

interface ReviewInvite {
  is_open: boolean;
  product_name: string | null;
  product_image: string | null;
}

// null = el enlace no existe
async function getInvite(token: string): Promise<ReviewInvite | null> {
  if (!REVIEW_TOKEN.test(token)) return null;
  const { data, error } = await getUncachedClient()
    .rpc('get_review_invite', { p_token: token })
    .maybeSingle<ReviewInvite>();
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

  let invite: ReviewInvite | null;
  try {
    invite = await getInvite(token);
  } catch (error) {
    console.error(error);
    return (
      <Notice title="Ahora mismo no podemos abrir esta página">
        <p>Espera unos minutos y vuelve a entrar desde el mismo enlace.</p>
      </Notice>
    );
  }

  if (!invite) {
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

  if (!invite.is_open) {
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

  const photo = invite.product_image && (
    <Image
      src={resolveImagePath(invite.product_image)}
      alt={invite.product_name ?? ''}
      fill
      priority
      sizes="(min-width: 1024px) 40vw, 96px"
      className="object-cover"
    />
  );

  return (
    <>
      <main className="px-gutter pt-8 md:pt-14 lg:grid lg:grid-cols-12 lg:gap-x-8">
        {/* La pieza: en escritorio, grande y fija a la izquierda; en móvil va pequeña junto al título */}
        {photo && (
          <div className="hidden lg:col-span-5 lg:block">
            <div className="sticky top-[calc(var(--header)+2.5rem)] h-[calc(100svh-var(--header)-5rem)] max-h-[44rem] bg-stone">
              <div className="blend absolute inset-0">{photo}</div>
            </div>
          </div>
        )}
        <div className={`mx-auto w-full max-w-xl lg:mx-0 lg:col-span-6 ${photo ? 'lg:col-start-7' : 'lg:col-start-1'}`}>
          <ReviewForm
            token={token}
            productName={invite.product_name}
            thumbnail={
              photo && (
                <div className="relative aspect-[4/5] w-24 shrink-0 bg-stone lg:hidden">
                  <div className="blend absolute inset-0">{photo}</div>
                </div>
              )
            }
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
