// Cómo se hace un encargo. La home (OrderSteps) cuenta cada paso con su texto; la página de contacto,
// solo el nombre y el plazo, porque el precio, el pago y el envío ya salen en «Antes de escribir».
export interface OrderStep {
  name: string;
  /** Cuándo pasa, en pocas palabras: lo que se pregunta primero */
  when: string;
  /** Solo en la home */
  text: string;
}

export const ORDER_STEPS: OrderStep[] = [
  {
    name: 'Eliges',
    when: 'Hoy',
    text: 'Una pieza de la web, una tela o una idea tuya. Nos lo cuentas por WhatsApp.',
  },
  {
    name: 'Se cose',
    when: 'Desde una semana',
    text: 'Antes de empezar te decimos el precio y el plazo: una semana como mínimo.',
  },
  {
    name: 'Es tuya',
    when: 'De 2 a 5 días',
    text: 'Te la enviamos a la península en 2 a 5 días laborables. Pagas por Bizum, transferencia o PayPal.',
  },
];
