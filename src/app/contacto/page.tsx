import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import Footer from '@/components/layout/Footer';
import { whatsappLink } from '@/lib/constants';
import { ORDER_STEPS } from '@/lib/order';
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import { faArrowRight } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

export const metadata: Metadata = {
  alternates: { canonical: '/contacto' },
  title: 'Contacto | Puntadas',
  description: 'Los encargos se hacen por WhatsApp. Te contamos telas, plazo y precio de cada pieza, sin compromiso.',
};

// Motivos para escribir: cada uno abre WhatsApp con el mensaje ya escrito,
// así el cliente escribe menos y la propietaria sabe de qué va antes de leerlo
const topics = [
  {
    name: 'Encargar una pieza',
    note: 'Dinos cuál de la web y te contamos plazo y precio.',
    message: 'Hola, me gustaría encargar una pieza de la web: ',
    image: '/images/bolso/tote/tote-otonal.webp',
    alt: 'Tote Otoño de cuadros marrones con volante',
    blend: true,
  },
  {
    name: 'Ponerle un nombre',
    note: 'Un nombre, unas iniciales o un mensaje bordado a mano.',
    message: 'Hola, me gustaría personalizar una pieza con un nombre o unas iniciales.',
    image: '/images/bolso/viaje.webp',
    alt: 'Bolsa de viaje de vichy con las iniciales CGA bordadas',
    blend: true,
  },
  {
    name: 'Una idea tuya',
    note: 'Otra tela, otro tamaño o algo que no está en la web.',
    message: 'Hola, tengo una idea para una pieza a medida: ',
    image: '/images/home/telas.webp',
    alt: 'Telas dobladas en el taller: vichy, flores y cuadros',
    blend: false,
  },
  {
    name: 'Ya tengo un pedido',
    note: 'Dudas sobre tu encargo, o si algo no ha llegado bien.',
    message: 'Hola, te escribo por un pedido que tengo con Puntadas.',
    image: '/images/etiqueta-puntadas.webp',
    alt: 'Etiqueta de tela de Puntadas',
    blend: true,
    // La etiqueta ocupa poco de su foto cuadrada: recortada se lee mejor
    fit: 'object-cover',
  },
];

// Lo que se pregunta antes de escribir (coincide con las preguntas frecuentes y la home)
const facts = [
  { term: 'Precio', value: 'Bajo consulta', note: 'Te lo decimos antes de empezar, sin compromiso.' },
  { term: 'Pago', value: 'Bizum, transferencia o PayPal', note: 'El que mejor te venga.' },
  { term: 'Envío', value: 'Península, de 2 a 5 días', note: 'Laborables, una vez cosida la pieza.' },
  { term: 'Respuesta', value: 'En menos de 24 horas', note: 'De lunes a viernes, de 10:00 a 18:00.' },
];

const delay = (ms: number) => ({ '--delay': `${ms}ms` }) as React.CSSProperties;

export default function ContactoPage() {
  return (
    <>
      <main>
        {/* Portada: texto, botón y motivos a la izquierda; la foto a la derecha (en móvil, entre el botón y los motivos) */}
        <section className="grid gap-y-12 px-gutter pt-10 md:pt-14 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-10">
          <div className="lg:col-span-6 lg:row-start-1">
            <h1 className="text-head" data-reveal>
              Hablemos de tu pieza
            </h1>
            <p className="mt-6 max-w-[46ch] text-body" data-reveal style={delay(80)}>
              Cada pieza se cose a mano y casi siempre por encargo. Escríbenos y te contamos telas, plazo y precio, sin
              compromiso.
            </p>
            {/* Los encargos se centralizan en WhatsApp: aquí no se ofrece Instagram como canal */}
            <a
              href={whatsappLink('Hola, me gustaría hacer un encargo a Puntadas.')}
              target="_blank"
              rel="noopener noreferrer"
              className="btn mt-8 w-full sm:w-auto"
              data-reveal
              style={delay(160)}
            >
              <FontAwesomeIcon icon={faWhatsapp} className="text-[1.125rem]" />
              Escribir por WhatsApp
            </a>
          </div>

          <div
            className="relative aspect-[4/5] overflow-hidden bg-stone sm:aspect-[3/2] lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:aspect-auto lg:h-[calc(100svh-var(--header)-7rem)] lg:max-h-[820px] lg:min-h-[520px]"
            data-reveal
            style={delay(120)}
          >
            <Image
              src="/images/contacto/capazo-playa.webp"
              alt="Capazo de Puntadas con volante de vichy, sobre la arena junto al mar"
              fill
              priority
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="drift object-cover object-[50%_60%]"
            />
          </div>

          {/* Motivos: cada fila abre WhatsApp con el mensaje escrito */}
          <div className="lg:col-span-6 lg:row-start-2">
            <h2 className="font-sans text-body" data-reveal>
              O dinos de qué se trata y te dejamos el mensaje escrito:
            </h2>
            <ul className="mt-5 grid gap-2">
              {topics.map((topic, i) => (
                <li key={topic.name} data-reveal style={delay(60 + i * 60)}>
                  <a
                    href={whatsappLink(topic.message)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="product-card flex items-center gap-4 p-2.5 pr-5 md:gap-5"
                  >
                    <div className="relative aspect-[4/5] w-14 shrink-0 overflow-hidden md:w-16">
                      <div className={`product-card-img absolute inset-0 ${topic.blend ? 'blend' : ''}`}>
                        <Image
                          src={topic.image}
                          alt=""
                          fill
                          sizes="64px"
                          className={topic.fit ?? (topic.blend ? 'object-contain' : 'object-cover')}
                        />
                      </div>
                    </div>
                    <span className="min-w-0 flex-1">
                      <span className="link-line font-display text-[1.375rem] leading-tight">{topic.name}</span>
                      <span className="product-card-meta mt-0.5 block text-small text-muted">{topic.note}</span>
                    </span>
                    <FontAwesomeIcon icon={faArrowRight} className="shrink-0 text-[0.875rem]" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Lo práctico, sobre arena: lo que se pregunta antes de escribir.
            Va entre dos secciones sobre hueso para que no se confunda con el footer (piedra). */}
        <section className="mt-section bg-sand px-gutter py-16 md:py-24" aria-labelledby="practico-title">
          <h2 id="practico-title" className="text-head" data-reveal>
            Antes de escribir
          </h2>
          <dl className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {facts.map((fact, i) => (
              <div key={fact.term} data-reveal style={delay(i * 80)}>
                <dt className="text-small">{fact.term}</dt>
                <dd className="mt-2">
                  <span className="block font-display text-lead leading-snug">{fact.value}</span>
                  <span className="mt-2 block text-small">{fact.note}</span>
                </dd>
              </div>
            ))}
          </dl>
          <Link href="/preguntas-frecuentes" className="btn-outline mt-12 w-full sm:w-auto" data-reveal>
            Más preguntas frecuentes
          </Link>
        </section>

        {/* El encargo, paso a paso, con lo que tarda cada parte */}
        <section className="grid gap-10 px-gutter pt-section lg:grid-cols-12 lg:gap-x-8" aria-labelledby="proceso-title">
          <div className="lg:col-span-4">
            <h2 id="proceso-title" className="text-head" data-reveal>
              Cómo es un encargo
            </h2>
            <p className="mt-6 max-w-[36ch] text-body" data-reveal style={delay(80)}>
              Sin prisas y sin sorpresas: nada se corta hasta que estás de acuerdo con la tela, el precio y el plazo.
            </p>
          </div>
          <ol className="grid gap-10 md:gap-14 lg:col-span-7 lg:col-start-6">
            {ORDER_STEPS.map((step, i) => (
              <li
                key={step.name}
                className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-8"
                data-reveal
                style={delay(i * 80)}
              >
                <div>
                  <h3 className="text-lead">{step.name}</h3>
                  <p className="mt-1 text-body">{step.when}</p>
                </div>
                <p className="max-w-[44ch] text-body sm:pt-1.5">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <Footer />
    </>
  );
}
