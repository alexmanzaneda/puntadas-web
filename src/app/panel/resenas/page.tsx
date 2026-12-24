import Link from 'next/link';
import PanelTabs from '@/components/panel/PanelTabs';
import ReviewActions from '@/components/panel/ReviewActions';
import ShareInvite from '@/components/panel/ShareInvite';
import Stars from '@/components/reviews/Stars';
import { requireAdmin } from '@/lib/panel';
import { REVIEW_PHOTOS_BUCKET, type PanelReview, type ReviewStatus } from '@/lib/reviews';

const VIEWS: { slug: string; status: ReviewStatus; label: string; empty: string }[] = [
  { slug: 'revisar', status: 'pending', label: 'Por revisar', empty: 'No hay ninguna reseña por revisar.' },
  { slug: 'aprobadas', status: 'approved', label: 'Aprobadas', empty: 'Todavía no has aprobado ninguna.' },
  { slug: 'rechazadas', status: 'rejected', label: 'Rechazadas', empty: 'No has rechazado ninguna.' },
  { slug: 'sin-contestar', status: 'invited', label: 'Sin contestar', empty: 'No hay enlaces pendientes de contestar.' },
];

const dateFormat = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' });

interface ReviewsPageProps {
  searchParams: Promise<{ ver?: string }>;
}

export default async function ReviewsPage({ searchParams }: ReviewsPageProps) {
  const { supabase } = await requireAdmin();
  const { ver } = await searchParams;
  const view = VIEWS.find((v) => v.slug === ver) ?? VIEWS[0];

  const { data, error } = await supabase
    .from('reviews')
    .select(
      'id, token, customer_label, status, author_name, body, rating, photo_path, submitted_at, created_at, products(name)'
    )
    .order('submitted_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .returns<PanelReview[]>();
  if (error) console.error('Reseñas del panel:', error);

  const all = data ?? [];
  const count = (status: ReviewStatus) => all.filter((r) => r.status === status).length;
  const reviews = all.filter((r) => r.status === view.status);

  // El bucket es privado: cada foto se enseña con un enlace que caduca en una hora
  const paths = reviews.flatMap((r) => (r.photo_path ? [r.photo_path] : []));
  const { data: signed } =
    paths.length > 0
      ? await supabase.storage.from(REVIEW_PHOTOS_BUCKET).createSignedUrls(paths, 3600)
      : { data: [] };
  const photoUrl = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));

  return (
    <main className="pt-4">
      <PanelTabs active="resenas" pending={count('pending')} />
      <h1 className="panel-title">Reseñas</h1>

      <Link href="/panel/resenas/pedir" className="panel-btn mt-6 w-full">
        Pedir una reseña
      </Link>

      <nav aria-label="Filtrar reseñas" className="mt-10">
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {VIEWS.map((option) => {
            const active = option.slug === view.slug;
            return (
              <li key={option.slug}>
                <Link
                  href={`/panel/resenas?ver=${option.slug}`}
                  aria-pressed={active}
                  aria-current={active ? 'page' : undefined}
                  className="panel-choice min-h-12"
                >
                  {option.label} ({count(option.status)})
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {error ? (
        <p role="alert" className="mt-8 text-body">
          No se han podido cargar las reseñas. Comprueba que tienes internet y vuelve a probar.
        </p>
      ) : reviews.length === 0 ? (
        <p className="mt-8 text-body">{view.empty}</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {reviews.map((review) => {
            const piece = review.products?.name ?? 'Pieza a medida';
            const url = review.photo_path && photoUrl.get(review.photo_path);
            return (
              <li key={review.id} className="bg-stone p-5">
                {review.status === 'invited' ? (
                  <>
                    <h2 className="panel-label">{review.customer_label}</h2>
                    <p className="mb-4 mt-1 text-small text-muted">
                      {piece} · Enlace creado el {dateFormat.format(new Date(review.created_at))}
                    </p>
                    <ShareInvite token={review.token} productName={review.products?.name ?? null} />
                  </>
                ) : (
                  <>
                    <Stars rating={review.rating ?? 0} />
                    <p className="mt-3 whitespace-pre-line break-words text-body">{review.body}</p>
                    {url && (
                      // Enlace firmado que caduca: next/image guardaría una copia de una foto privada
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={url} alt={`Foto de ${review.author_name}`} className="mt-4 max-h-96 max-w-full" />
                    )}
                    <h2 className="mt-4 font-sans text-body font-medium">{review.author_name}</h2>
                    <p className="text-small text-muted">
                      {piece} · Encargo de {review.customer_label}
                      {review.submitted_at && ` · ${dateFormat.format(new Date(review.submitted_at))}`}
                    </p>
                  </>
                )}
                <ReviewActions id={review.id} status={review.status} />
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
