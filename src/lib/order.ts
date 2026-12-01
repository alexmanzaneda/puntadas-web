// Cómo se hace un encargo. Lo cuentan la home (OrderSteps) y la página de contacto:
// los textos viven aquí para que las dos digan siempre lo mismo (plazos, envío, pago).
export interface OrderStep {
  name: string;
  /** Cuándo pasa, en pocas palabras: lo que se pregunta primero */
  when: string;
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
    text: 'Se corta, se cose, se forra y se remata a mano. Antes de empezar te decimos el precio y el plazo: una semana como mínimo.',
  },
  {
    name: 'Es tuya',
    when: 'De 2 a 5 días',
    text: 'Te la enviamos a la península en 2 a 5 días laborables. Pagas por Bizum, transferencia o PayPal.',
  },
];
