import Link from 'next/link';

// Las dos partes del panel. `pending`: reseñas por revisar
export default function PanelTabs({ active, pending }: { active: 'piezas' | 'resenas'; pending: number }) {
  return (
    <nav aria-label="Panel" className="mb-6">
      <ul className="flex gap-8">
        <li>
          <Link href="/panel" aria-current={active === 'piezas' ? 'page' : undefined} className="panel-tab">
            Piezas
          </Link>
        </li>
        <li>
          <Link href="/panel/resenas" aria-current={active === 'resenas' ? 'page' : undefined} className="panel-tab">
            Reseñas{pending > 0 && ` (${pending} por revisar)`}
          </Link>
        </li>
      </ul>
    </nav>
  );
}
