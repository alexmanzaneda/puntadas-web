import Link from 'next/link';
import PanelTabs from '@/components/panel/PanelTabs';
import ReviewActions from '@/components/panel/ReviewActions';
import { ChangeReviewLink, ShareReviewLink } from '@/components/panel/ReviewLink';
import Stars from '@/components/reviews/Stars';
import { requireAdmin } from '@/lib/panel';
import { REVIEW_PHOTOS_BUCKET, type PanelReview, type ReviewStatus } from '@/lib/reviews';

const VIEWS: { slug: string; status: ReviewStatus; label: string; empty: string }[] = [
  { slug: 'revisar', status: 'pending', label: 'Por revisar', empty: 'No hay ninguna reseña por revisar.' },
  { slug: 'aprobadas', status: 'approved', label: 'Aprobadas', empty: 'Todavía no has aprobado ninguna.' },
  { slug: 'rechazadas', status: 'rejected', label: 'Rechazadas', empty: 'No has rechazado ninguna.' },
];

const dateFormat = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' });

interface ReviewsPageProps {
  searchParams: Promise<{ ver?: string }>;
}

export default async function ReviewsPage({ searchParams }: ReviewsPageProps) {
  const { supabase } = await requireAdmin();
  const { ver } = await searchParams;
  const view = VIEWS.find((v) => v.slug === ver) ?? VIEWS[0];

  const [{ data, error }, { data: link, error: linkError }] = await Promise.all([
    supabase
      .from('reviews')
      .select('id, status, author_name, full_name, body, rating, photo_path, submitted_at')
      .order('submitted_at', { ascending: false })
      .returns<PanelReview[]>(),
    supabase.from('review_link').select('token').maybeSingle<{ token: string }>(),
  ]);
  if (error || linkError) console.error('Reseñas del panel:', error ?? linkError);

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

      {link && (
        <>
          <p className="mt-3 text-body">Pídesela a tus clientes: elige su chat y envía el mensaje.</p>
          <ShareReviewLink token={link.token} />
        </>
      )}

      <nav aria-label="Filtrar reseñas" className="mt-10">
        <ul className="grid grid-cols-3 gap-2">
          {VIEWS.map((option) => {
            const active = option.slug === view.slug;
            return (
              <li key={option.slug}>
                <Link
                  href={`/panel/resenas?ver=${option.slug}`}
                  aria-pressed={active}
                  aria-current={active ? 'page' : undefined}
                  className="panel-choice h-full flex-col px-1 py-2 !leading-snug"
                >
                  <span>{option.label}</span>
                  <span>{count(option.status)}</span>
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
            const url = review.photo_path && photoUrl.get(review.photo_path);
            return (
              <li key={review.id} className="bg-stone p-5">
                <Stars rating={review.rating} />
                <p className="mt-3 whitespace-pre-line break-words text-body">{review.body}</p>
                {url && (
                  // Enlace firmado que caduca: next/image guardaría una copia de una foto privada
                  // Hueco cuadrado reservado: al cargar la foto no se mueven los botones de debajo
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={url} alt={`Foto de ${review.author_name}`} className="mt-4 aspect-square w-full max-w-sm object-contain object-left" />
                )}
                <h2 className="mt-4 break-words font-sans text-body font-medium">{review.author_name}</h2>
                <p className="break-words text-small text-muted">
                  {review.full_name} (solo lo ves tú) · {dateFormat.format(new Date(review.submitted_at))}
                </p>
                <ReviewActions id={review.id} status={review.status} />
              </li>
            );
          })}
        </ul>
      )}

      {link && (
        <div className="mt-16">
          <ChangeReviewLink />
        </div>
      )}
    </main>
  );
}
