import Image from 'next/image';
import { ORDER_STEPS } from '@/lib/order';

// Los textos vienen de lib/order.ts (los comparte la página de contacto); aquí solo va la foto de cada paso
const visuals = [
  {
    // La tela, antes de cortarla: foto real del taller, con su propio fondo (sin fundir con la piedra)
    image: '/images/home/telas.webp',
    alt: 'Pilas de telas dobladas sobre la mesa del taller: vichy, flores, cuadros y leopardo',
    tile: 'bg-stone',
    size: 'aspect-[4/5]',
    span: 'md:col-span-4',
    position: 'object-cover object-[50%_40%]',
    blend: false,
  },
  {
    image: '/images/home/paso-se-cose.webp',
    alt: 'Costura del volante marrón de la Tote Otoño, de cerca',
    tile: 'bg-sand',
    size: 'aspect-[4/5]',
    span: 'md:col-span-4',
    position: 'object-cover',
  },
  {
    image: '/images/home/paso-es-tuya.webp',
    alt: 'Tote Vichy con su correa para el móvil a juego',
    tile: 'bg-stone',
    size: 'aspect-[4/5]',
    span: 'md:col-span-4',
    position: 'object-cover',
  },
];

const steps = ORDER_STEPS.map((step, i) => ({ ...step, ...visuals[i] }));

// Cómo se hace un encargo: tres fotos iguales en fila, de izquierda a derecha.
// De la tela a la pieza: las telas del taller, la costura de cerca y la pieza terminada.
export default function OrderSteps() {
  return (
    <section className="pt-section" aria-labelledby="encargo-title">
      <div className="px-gutter">
        <div>
          <h2 id="encargo-title" className="text-head" data-reveal style={{ '--delay': '80ms' } as React.CSSProperties}>
            Así se hace un encargo
          </h2>
        </div>

        <ol className="mt-10 grid gap-12 md:mt-16 md:grid-cols-12 md:gap-x-5">
          {steps.map((step, i) => (
            <li
              key={step.name}
              className={step.span}
              data-reveal
              style={{ '--delay': `${i * 100}ms` } as React.CSSProperties}
            >
              <div className={`group relative overflow-hidden ${step.tile} ${step.size}`}>
                <div className={`absolute inset-0 ${'blend' in step && step.blend === false ? '' : 'blend'}`}>
                  <Image
                    src={step.image}
                    alt={step.alt}
                    fill
                    sizes="(min-width: 768px) 40vw, 100vw"
                    className={`img-zoom ${step.position}`}
                  />
                </div>
              </div>
              <h3 className="mt-5 text-lead">{step.name}</h3>
              <p className="mt-2 max-w-[40ch] text-body">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
