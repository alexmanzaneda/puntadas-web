import type { Metadata } from 'next';
import LegalPage from '@/components/ui/LegalPage';

export const metadata: Metadata = {
  alternates: { canonical: '/politica-privacidad' },
  title: 'Privacidad | Puntadas',
  description:
    'Qué datos tuyos usamos: los que nos das por WhatsApp para tu encargo y los de tu reseña, si nos dejas una.',
};

export default function PoliticaPrivacidadPage() {
  return (
    <LegalPage
      title="Privacidad"
      intro="Esta web es un catálogo. Solo guarda datos tuyos si nos dejas una reseña."
      sections={[
        {
          title: 'Recogida de datos',
          body: (
            <p>
              Puedes ver toda la web sin darnos ningún dato: no hay cuentas de usuario. La única excepción son las
              reseñas, que escribes tú si quieres.
            </p>
          ),
        },
        {
          title: 'Reseñas',
          body: (
            <>
              <p>
                Después de un encargo podemos mandarte un enlace para que nos dejes una reseña. Guardamos lo que escribes
                ahí: tu nombre y apellido, las estrellas, el texto y la foto, si la añades. En la web solo sale la inicial
                de tu apellido; el apellido completo lo usamos para comprobar que el encargo es tuyo.
              </p>
              <p>
                Leemos cada reseña antes de publicarla y <strong>solo se publica con tu permiso</strong>, que nos das al
                enviarla. Se guarda en Supabase, el servicio donde está la base de datos de la web. Puedes pedirnos por
                WhatsApp que la quitemos cuando quieras y la borraremos, también la foto.
              </p>
            </>
          ),
        },
        {
          title: 'Comunicación por WhatsApp',
          body: (
            <p>
              Cuando nos escribes por WhatsApp, los datos que compartes (nombre, teléfono, lo que quieres encargar) los
              gestionamos solo nosotros y WhatsApp, y únicamente para atender tu encargo.{' '}
              <strong>No los compartimos con terceros</strong> ni los usamos para otra cosa.
            </p>
          ),
        },
        {
          title: 'Seguimiento y análisis',
          body: (
            <p>
              Usamos <strong>Vercel Web Analytics</strong> para conocer de forma agregada cuántas visitas recibe la web,
              qué páginas se ven y desde dónde se llega a ellas. No usa cookies ni nos permite identificarte, y no usamos
              Google Analytics ni otros sistemas de seguimiento publicitario.
            </p>
          ),
        },
        {
          title: 'Tus derechos',
          body: (
            <p>
              Si nos has dado datos por WhatsApp o en una reseña y quieres que los borremos, pídenoslo por WhatsApp y lo haremos lo
              antes posible.
            </p>
          ),
        },
      ]}
      note="Última actualización: 24 de diciembre de 2026."
    />
  );
}
