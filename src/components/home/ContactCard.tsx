import Image from 'next/image';
import { whatsappLink } from '@/lib/constants';
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

// Cierre de la home, sobre arena: una pieza abierta (el forro de rayas y las asas, de cerca) y, al lado,
// el título, una frase y el botón de WhatsApp (plazos y envío ya los cuenta «Así se hace un encargo»).
// La foto va a su tamaño, sin ampliar: de cerca se notaría la compresión y se leería la etiqueta.
// Móvil y tablet en vertical: primero el texto y el botón, debajo la foto.
export default function ContactCard() {
  return (
    <section className="mt-section bg-sand" aria-labelledby="contacto-title">
      <div className="grid gap-12 px-gutter py-16 md:py-24 split:grid-cols-12 split:items-center split:gap-x-8">
        <div className="split:order-2 split:col-span-4 split:col-start-8" data-reveal>
          <h2 id="contacto-title" className="text-head">
            Encarga la tuya
          </h2>
          <p className="mt-4 max-w-[34ch] text-body">Escríbenos y te contamos telas, plazo y precio. Sin compromiso.</p>
          <a
            href={whatsappLink('Hola, me gustaría encargar una pieza de Puntadas.')}
            target="_blank"
            rel="noopener noreferrer"
            className="btn mt-8 w-full sm:w-auto"
          >
            <FontAwesomeIcon icon={faWhatsapp} className="text-[1.125rem]" />
            Escribir por WhatsApp
          </a>
        </div>

        <div
          className="relative aspect-square w-full overflow-hidden bg-stone split:order-1 split:col-span-6 split:max-h-[80svh] split:w-auto"
          data-reveal
          style={{ '--delay': '120ms' } as React.CSSProperties}
        >
          <div className="blend drift absolute inset-0">
            <Image
              src="/images/bolso/tote/tote-blanca-detalle2.webp"
              alt="Tote Pana blanca abierta: el forro de rayas beige con su bolsillo y las asas de cinta tejida"
              fill
              sizes="(min-width: 1280px) 50vw, (min-width: 768px) and (orientation: landscape) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
