import type { Metadata } from 'next';
import Link from 'next/link';

// El panel no aparece en buscadores (además de Disallow en robots.txt)
export const metadata: Metadata = {
  title: 'Tu panel | Puntadas',
  robots: { index: false, follow: false },
};

// Cabecera propia del panel: el nombre de la marca (vuelve a la lista) y un enlace a la web
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh bg-paper">
      <header className="sticky top-0 z-30 bg-paper">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-5">
          <Link href="/panel" className="font-display text-2xl tracking-[0.1em]">
            PUNTADAS
          </Link>
          <Link href="/" className="link-line text-body" target="_blank" rel="noopener noreferrer">
            Ver la web
          </Link>
        </div>
      </header>
      <div className="mx-auto max-w-2xl px-5 pb-16">{children}</div>
    </div>
  );
}
