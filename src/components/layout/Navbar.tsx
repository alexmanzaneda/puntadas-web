'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { categoryCovers, getCategoryRoute } from '@/lib/categories';
import { INSTAGRAM_URL, WHATSAPP_URL } from '@/lib/constants';
import Wordmark from '@/components/ui/Wordmark';

const infoLinks = [
  { href: '/#personaliza', label: 'Personaliza con tu nombre' },
  { href: '/nosotros', label: 'El taller' },
  { href: '/preguntas-frecuentes', label: 'Preguntas frecuentes' },
  { href: '/contacto', label: 'Contacto' },
];

// Fondo de la cabecera: velo translúcido con desenfoque (ver .bar-glass en globals.css)
const BAR = 'bar-glass';

// Tres líneas de 1 px que se cruzan en una × al abrir el menú (animación en .menu-icon, globals.css).
// Cada línea de fuera va en un <g> que la lleva al centro y la línea gira dentro: así se mueven en dos tiempos.
// Líneas en medios píxeles (.5, 6.5, 12.5) para que queden nítidas; la × final mide unos 15,5 px
function MenuIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 22 13" className="menu-icon h-[13px] w-[22px] overflow-visible">
      <g stroke="currentColor" strokeWidth="1">
        <g className="bar-move bar-top">
          <path className="bar-turn" d="M0 .5h22" />
        </g>
        <path className="bar-mid" d="M0 6.5h22" />
        <g className="bar-move bar-bottom">
          <path className="bar-turn" d="M0 12.5h22" />
        </g>
      </g>
    </svg>
  );
}

// Sobre de línea fina (1 px), a juego con el menú: rectángulo, V de las esquinas de arriba al centro y las
// dos diagonales de abajo. Al abrir (.envelope-icon en globals.css), una copia de la V —la solapa— se voltea
// hacia arriba y la V de siempre queda como boca del bolsillo, por la que asoma el papel. Orden de dibujo,
// de atrás adelante: solapa, sobre, papel (recortado por la boca) y, delante, la boca y las diagonales.
function EnvelopeIcon() {
  // id del recorte, único por si el icono se repite algún día (sin los caracteres especiales de useId)
  const pocketId = `envelope-pocket-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 22 14"
      className="envelope-icon h-[14px] w-[22px] overflow-visible"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinejoin="miter"
    >
      <defs>
        {/* Todo lo que queda por encima de la boca del bolsillo */}
        <clipPath id={pocketId}>
          <path d="M-3-14H25V.5H21.5L11 7.5.5.5H-3z" />
        </clipPath>
      </defs>
      <path className="envelope-flap" d="M.5.5 11 7.5 21.5.5" />
      <path d="M.5.5h21v13H.5z" />
      {/* Papel en el tono del fondo de la web, para tapar lo que queda detrás */}
      <g clipPath={`url(#${pocketId})`}>
        <rect className="envelope-letter" x="3.5" y="-3.5" width="15" height="16" fill="var(--paper)" />
      </g>
      <path d="M.5.5 11 7.5 21.5.5M.5 13.5l8.1-7.6M21.5 13.5l-8.1-7.6" />
    </svg>
  );
}

// Cabecera de tamaño fijo: desde 1280 px, las cuatro secciones a la izquierda y el logo (puntadasbcn) en el centro;
// por debajo (móvil y tablet), el menú a pantalla completa con las fotos de cada categoría.
// El menú se abre bajo la cabecera, que se queda encima: el mismo botón abre y cierra, y su icono se transforma.
export default function Navbar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const close = () => setIsOpen(false);
  // Sobre de «Encargar»: abierto mientras estás en contacto; al tocarlo empieza a abrirse ya, sin esperar a la página
  const [isOrdering, setIsOrdering] = useState(false);
  const isEnvelopeOpen = pathname === '/contacto' || isOrdering;

  // Menú abierto: sin scroll de fondo, el resto de la página inactivo (solo cabecera y menú) y Escape para salir
  useEffect(() => {
    if (!isOpen) return;
    const header = headerRef.current;
    const menu = menuRef.current;
    const rest = Array.from(document.body.children).filter(
      (el) => !el.hasAttribute('inert') && !(header && el.contains(header)) && !(menu && el.contains(menu)),
    );
    rest.forEach((el) => el.setAttribute('inert', ''));
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setIsOpen(false);
      toggleRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      rest.forEach((el) => el.removeAttribute('inert'));
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  useEffect(() => {
    setIsOpen(false);
    setIsOrdering(false);
  }, [pathname]);

  // El panel de la propietaria tiene su propia cabecera
  if (pathname.startsWith('/panel')) return null;

  return (
    <>
      <header ref={headerRef} className={`sticky top-0 z-50 ${BAR}`}>
        <div className="grid h-header grid-cols-[1fr_auto_1fr] items-center px-gutter">
          {/* Escritorio: secciones */}
          {/* Entre 1280 y 1535 px los enlaces van más juntos para no pegarse al logo */}
          <nav aria-label="Secciones" className="hidden pr-6 xl:block">
            <ul className="flex gap-5 2xl:gap-10">
              {categoryCovers.map((cover) => {
                const href = getCategoryRoute(cover.category);
                return (
                  <li key={cover.category}>
                    <Link
                      href={href}
                      aria-current={pathname === href ? 'page' : undefined}
                      className="label link-line max-2xl:tracking-[0.08em]"
                    >
                      {cover.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Móvil y tablet: abre y cierra el menú */}
          <button
            ref={toggleRef}
            type="button"
            onClick={() => setIsOpen((open) => !open)}
            aria-expanded={isOpen}
            aria-controls="site-menu"
            className="flex h-11 w-11 items-center justify-self-start xl:hidden"
          >
            <MenuIcon />
            <span className="sr-only">Menú</span>
          </button>

          {/* El logo: «puntadasbcn» dibujado; su alto (--step-logo) crece con la pantalla y es lo más grande de la web */}
          <Link href="/" aria-label="Puntadas, inicio" onClick={close} className="block">
            <Wordmark className="h-[var(--step-logo)]" />
          </Link>

          {/* A la derecha, el encargo: lleva a contacto, donde se explica el proceso y está el botón de WhatsApp.
              En móvil el texto no cabe junto al logo y se ve solo el sobre */}
          <Link
            href="/contacto"
            aria-current={pathname === '/contacto' ? 'page' : undefined}
            className="label link-line hidden justify-self-end md:block"
          >
            Encargar
          </Link>
          <Link
            href="/contacto"
            aria-label="Encargar"
            aria-current={pathname === '/contacto' ? 'page' : undefined}
            data-open={isEnvelopeOpen || undefined}
            onClick={(e) => {
              close();
              // Solo un toque normal: abrir en otra pestaña no cambia de página aquí
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) setIsOrdering(true);
            }}
            className="flex h-11 w-11 items-center justify-end justify-self-end md:hidden"
          >
            <EnvelopeIcon />
          </Link>
        </div>
      </header>

      {/* Siempre montado para que también se deslice al cerrar (.site-menu en globals.css);
          cerrado queda fuera de la pantalla, oculto e inactivo */}
      <div
        ref={menuRef}
        id="site-menu"
        data-open={isOpen || undefined}
        inert={!isOpen}
        className="site-menu fixed inset-0 z-[45] overflow-y-auto bg-paper pt-header xl:hidden"
      >
        <nav aria-label="Menú" className="px-gutter pb-20 pt-8">
          {/* Categorías: el nombre en serif manda y la foto pequeña acompaña, para que todo el menú quepa sin scroll */}
          <ul className="grid gap-y-3">
            {categoryCovers.map((cover) => (
              <li key={cover.category}>
                <Link
                  href={getCategoryRoute(cover.category)}
                  aria-current={pathname === getCategoryRoute(cover.category) ? 'page' : undefined}
                  onClick={close}
                  className="group flex items-center justify-between gap-6"
                >
                  <span className="font-display text-head">{cover.label}</span>
                  <div className="relative aspect-[4/5] w-[60px] shrink-0 overflow-hidden bg-stone md:w-20">
                    <div className={`absolute inset-0 ${cover.blend === false ? '' : 'blend'}`}>
                      <Image src={cover.image} alt="" fill sizes="80px" className="img-zoom object-cover" />
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          <ul className="mt-10">
            {infoLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={close}
                  className="group flex min-h-14 items-center justify-between font-display text-lead"
                >
                  {link.label}
                  <span
                    aria-hidden="true"
                    className="font-sans text-small transition-transform duration-500 group-hover:translate-x-1"
                  >
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex gap-8">
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="label link-line">
              WhatsApp
            </a>
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="label link-line">
              Instagram
            </a>
          </div>
        </nav>
      </div>
    </>
  );
}
