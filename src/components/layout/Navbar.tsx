'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { categoryCovers, getCategoryRoute } from '@/lib/categories';
import { INSTAGRAM_URL, WHATSAPP_URL } from '@/lib/constants';

const infoLinks = [
  { href: '/#personaliza', label: 'Personaliza con tu nombre' },
  { href: '/nosotros', label: 'El taller' },
  { href: '/preguntas-frecuentes', label: 'Preguntas frecuentes' },
  { href: '/contacto', label: 'Contacto' },
];

// Fondo de la cabecera: velo translúcido con desenfoque (ver .bar-glass en globals.css)
const BAR = 'bar-glass';

function MenuIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 22 12" className="h-3 w-[22px]">
      <path d="M0 .5h22M0 6h22M0 11.5h22" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

// Sobre de línea fina (1 px), a juego con el menú: rectángulo, solapa en V y las dos diagonales de abajo
function EnvelopeIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 22 14" className="h-[14px] w-[22px]" fill="none">
      <path
        d="M.5.5h21v13H.5zM.5.5 11 7.5 21.5.5M.5 13.5l8.1-7.6M21.5 13.5l-8.1-7.6"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4">
      <path d="M1 1l14 14M15 1L1 15" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

// Cabecera de tamaño fijo: desde 1280 px, las cuatro secciones a la izquierda y PUNTADAS en el centro;
// por debajo (móvil y tablet), el menú a pantalla completa con las fotos de cada categoría.
export default function Navbar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Menú abierto: sin scroll de fondo, foco en cerrar y Escape para salir
  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setIsOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  useEffect(() => setIsOpen(false), [pathname]);

  // El panel de la propietaria tiene su propia cabecera
  if (pathname.startsWith('/panel')) return null;

  return (
    <>
      <header className={`sticky top-0 z-40 ${BAR}`}>
        <div className="grid h-header grid-cols-[1fr_auto_1fr] items-center px-gutter">
          {/* Escritorio: secciones */}
          {/* Entre 1280 y 1535 px los enlaces van más juntos para no pegarse a PUNTADAS */}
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

          {/* Móvil: menú */}
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            aria-expanded={isOpen}
            aria-controls="site-menu"
            className="flex h-11 w-11 items-center justify-self-start xl:hidden"
          >
            <MenuIcon />
            <span className="sr-only">Abrir menú</span>
          </button>

          <Link href="/" aria-label="Puntadas, inicio" className="font-display text-brand font-normal">
            PUNTADAS
          </Link>

          {/* A la derecha, el encargo: lleva a contacto, donde se explica el proceso y está el botón de WhatsApp.
              En móvil el texto no cabe junto a PUNTADAS y se ve solo el sobre */}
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
            className="flex h-11 w-11 items-center justify-end justify-self-end md:hidden"
          >
            <EnvelopeIcon />
          </Link>
        </div>
      </header>

      {isOpen && (
        <div
          id="site-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menú"
          className="fixed inset-0 z-50 overflow-y-auto bg-paper xl:hidden"
        >
          <div className={`sticky top-0 z-10 grid h-header grid-cols-[1fr_auto_1fr] items-center px-gutter ${BAR}`}>
            <button
              ref={closeRef}
              type="button"
              onClick={() => setIsOpen(false)}
              className="flex h-11 w-11 items-center justify-self-start"
            >
              <CloseIcon />
              <span className="sr-only">Cerrar menú</span>
            </button>
            <Link href="/" onClick={() => setIsOpen(false)} className="font-display text-brand font-normal">
              PUNTADAS
            </Link>
            <Link
              href="/contacto"
              aria-label="Encargar"
              onClick={() => setIsOpen(false)}
              className="flex h-11 w-11 items-center justify-end justify-self-end"
            >
              <EnvelopeIcon />
            </Link>
          </div>

          <nav className="px-gutter pb-20 pt-8">
            {/* Categorías: el nombre en serif manda y la foto pequeña acompaña, para que todo el menú quepa sin scroll */}
            <ul className="grid gap-y-3">
              {categoryCovers.map((cover, i) => (
                <li key={cover.category} data-menu-item style={{ animationDelay: `${i * 70}ms` }}>
                  <Link
                    href={getCategoryRoute(cover.category)}
                    aria-current={pathname === getCategoryRoute(cover.category) ? 'page' : undefined}
                    onClick={() => setIsOpen(false)}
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
                    onClick={() => setIsOpen(false)}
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
      )}
    </>
  );
}
