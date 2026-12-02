import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faInstagram, faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import { categoryCovers, getCategoryRoute } from '@/lib/categories';
import { INSTAGRAM_URL, WHATSAPP_URL } from '@/lib/constants';

const helpLinks = [
  { href: '/nosotros', label: 'El taller' },
  { href: '/preguntas-frecuentes', label: 'Preguntas frecuentes' },
  { href: '/devoluciones', label: 'Devoluciones' },
  { href: '/contacto', label: 'Contacto' },
];

const legalLinks = [
  { href: '/politica-privacidad', label: 'Privacidad' },
  { href: '/politica-cookies', label: 'Cookies' },
];

const socialLinks = [
  { href: INSTAGRAM_URL, label: 'Instagram de Puntadas', icon: faInstagram },
  { href: WHATSAPP_URL, label: 'Escríbenos por WhatsApp', icon: faWhatsapp },
];

// Cierre sobrio y compacto: un escalón de tono (piedra), la frase con las redes,
// dos columnas de enlaces y la línea legal centrada bajo una línea fina
export default function Footer() {
  return (
    <footer className="mt-section bg-stone px-gutter">
      <div className="grid grid-cols-2 gap-x-6 gap-y-6 pt-10 md:grid-cols-12 md:gap-x-8 md:pt-16">
        <div className="col-span-2 md:col-span-6 xl:col-span-5">
          <p className="max-w-[24ch] font-display text-lead">Cosido a mano en Barcelona, una pieza cada vez.</p>
          {/* Los iconos van centrados en una zona táctil de 44 px: el margen negativo los alinea con el texto */}
          <ul className="-ml-[11px] mt-2 flex gap-1 md:mt-4">
            {socialLinks.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={link.label}
                  className="flex size-11 items-center justify-center transition-opacity duration-500 hover:opacity-60"
                >
                  <FontAwesomeIcon icon={link.icon} className="text-[1.375rem]" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* En móvil el catálogo ya está en el menú de la cabecera (siempre a la vista): aquí solo desde tablet */}
        <nav aria-label="Catálogo" className="hidden md:col-span-3 md:col-start-7 md:block">
          <h2 className="font-sans text-small text-muted">Catálogo</h2>
          <ul className="mt-3 space-y-2">
            {categoryCovers.map((cover) => (
              <li key={cover.category}>
                <Link href={getCategoryRoute(cover.category)} className="link-line text-small">
                  {cover.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* En móvil, solo grupo de enlaces: sin título visible y en 2 × 2 */}
        <nav aria-label="Ayuda" className="col-span-2 md:col-span-3">
          <h2 className="sr-only font-sans text-small text-muted md:not-sr-only">Ayuda</h2>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2 md:mt-3 md:block md:space-y-2">
            {helpLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="link-line text-small">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {/* Línea legal: centrada en una sola línea bajo una línea fina.
          En móvil sin «Barcelona» (ya lo dice la frase) para que quepa hasta en 320 px */}
      <div className="mt-8 flex flex-wrap items-center justify-center border-t border-line pb-5 pt-4 text-small text-muted md:mt-12 md:pb-6 md:pt-5">
        <p>
          © {new Date().getFullYear()} Puntadas<span className="hidden md:inline"> · Barcelona</span>
        </p>
        <ul className="flex items-center">
          {legalLinks.map((link) => (
            <li key={link.href} className="flex items-center">
              <span aria-hidden="true">&nbsp;·&nbsp;</span>
              <Link href={link.href} className="link-line">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
