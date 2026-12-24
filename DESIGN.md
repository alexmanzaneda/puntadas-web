# DESIGN.md · Puntadas

Identidad visual de puntadasbcn.com. Es la referencia para cualquier pantalla nueva (incluido el futuro panel de la propietaria) y la base de la futura skill `marca-puntadas`. Si algo de aquí choca con el código, manda este documento: arregla el código o actualiza el documento, pero no los dejes distintos.

Estado: **v2, octubre 2026**. Rediseño completo inspirado en la dirección de arte de Polène Paris, aplicado a todas las vistas (home, catálogo, ficha, el taller, contacto, preguntas frecuentes, páginas legales y 404). Solo fotos de la sesión nueva (`original-photos/puntadasbcn/postAI/`).

---

## 1. La idea

> **Minimalismo cálido de boutique: tonos hueso, piedra y arena, tinta carbón, mucho aire, y la pieza cosida a mano como única protagonista.**

- **Referente:** Polène Paris. Se toma el principio (nombre grande y centrado, menú a pantalla completa con fotos, fotos sobre fondos de piedra, mayúsculas pequeñas solo en la navegación, footer sobrio), nunca su logotipo, textos ni composiciones exactas.
- **Lo que solo tiene Puntadas:** las telas (vichy, pana, ikat, toile, flores), los volantes y el bordado a mano. Las fotos de cerca y la pila de telas del taller lo cuentan mejor que cualquier texto.
- **Lo que se puede tocar:** el **nombre bordado en vivo** (`#personaliza`). Escribes un nombre, lo ves bordado en la Tote Dinos y el botón abre WhatsApp con el mensaje escrito.
- **Nada de precios.** Toda acción acaba en WhatsApp.

## 2. Color

| Token | Valor | Uso |
|---|---|---|
| `--paper` · `bg-paper` | `#F9F6F0` | Hueso: fondo de toda la web |
| `--stone` · `bg-stone` | `#F2EFE9` | Piedra: fondo de todas las fotos de producto, paneles suaves |
| `--sand` · `bg-sand` | `#E6E2DD` | Arena: un escalón más; segundo panel del hero y sección de personalización |
| `--ink` · `text-ink` / `bg-ink` | `#1C1B1A` | Carbón: todo el texto corrido y el botón principal |
| `--ink-soft` | `#33312E` | Hover del botón principal |
| `--muted` · `text-muted` | `#6B6660` | Solo lo secundario: etiquetas, notas, categoría en tarjetas (≥ 4.5:1 sobre hueso y piedra; **sobre arena usa carbón**) |
| `--line` · `border-line` | `rgba(28,27,26,.14)` | Líneas divisorias finas y claras (ver §3) |

Reglas:
- **Nunca `#FFFFFF` ni negro puro.** Nada de colores saturados en la interfaz: el color lo ponen las piezas.
- Sin degradados, sin sombras, sin `rounded-*` (esquinas rectas en todo). El único desenfoque es el de la cabecera, y el único desvanecido, el de los filtros de categoría en móvil (máscara de transparencia, no un degradado de color).
- Las fotos de estudio llevan fondo blanco y se funden con la piedra con `.blend` (`mix-blend-mode: multiply`), aplicada al **contenedor**, no al `<img>`.

## 3. Tipografía

| Familia | Uso | Carga |
|---|---|---|
| **Cormorant Garamond** (`font-display`) | Nombre de la marca, `h1`–`h3`, nombres de pieza. Pesos 300/400/500; cursiva solo para el nombre bordado en vivo. **No se cambia.** | `next/font/google`, variable `--font-display` |
| **DM Sans** (`font-sans`) | Párrafos, menús, botones y notas, todo en peso 400 (con 300 sobre hueso se lee lavado). | `next/font/google`, variable `--font-text` |

Escala (tokens en `globals.css`, clases de Tailwind). **Ningún texto de la web es más grande que el logo de la cabecera**, tampoco el del footer ni el nombre bordado en vivo (limitado al 90 % del logo: `min(…, calc(var(--step-logo) * 0.9))`). Si añades un tamaño más grande que `--step-head`, compruébalo contra el logo en todos los anchos:

| Clase | Tamaño | Uso |
|---|---|---|
| `--step-logo` | 33 → 58 px | Alto del logo de la cabecera (ver §11): 33 px en móvil, 46 en tablet y 58 desde 1130 px. Lo más grande de la web. Tamaño fijo: no cambia al hacer scroll |
| `text-head` | 26 → 50 px | `h1` y `h2` |
| `text-lead` | 22 → 28 px | `h3`, nombres en listas, enlaces del menú |
| `text-body` | 16–17 px, interlineado 1.7 | Texto corrido, en carbón |
| `text-small` | 14 px | Notas, enlaces del footer |
| `.label` | 13 px, MAYÚSCULAS, tracking 0.16em | **Solo** el menú y los botones (`.btn`, `.btn-outline`). Todo lo demás (categoría bajo el nombre, ruta, filtros, footer, enlaces de texto, etiquetas de formulario) va en `text-small` o `text-body`, en minúscula normal |

Reglas:
- Titulares en dos líneas como máximo.
- **No poner etiquetas en mayúsculas encima de cada título** (el típico "kicker"): es un tic de plantilla. Las mayúsculas pequeñas espaciadas son solo para el menú y los botones; repartidas por toda la página son el tic más reconocible de las webs hechas con IA.
- **Líneas divisorias: finas, claras y con intención.** Lo primero es separar con espacio o con un escalón de tono (hueso → piedra). Cuando eso no basta, una línea de 1 px en `border-line` es una buena herramienta para separar secciones o bloques, como el cierre legal del footer. Siempre de 1 px, siempre `--line` (nunca carbón ni gris sólido), sin doblarlas y sin poner una entre cada elemento: si toda la página está rayada, deja de separar. Además de esas, siguen el filo de `.btn-outline`, el subrayado de `.link-line` y el del campo de texto del nombre bordado.
- Nada de numeración decorativa (01, 02, 03).

## 4. Espacio y retícula

- Márgenes laterales `px-gutter`: 20 px en móvil, 40 px desde 768 px.
- Separación entre secciones `pt-section` / `mt-section`: 96 px en móvil, 160 px en escritorio.
- Retícula de 12 columnas en escritorio, asimétrica pero equilibrada (por ejemplo, 5 + 5 con una columna de aire, o 7 + 5 en la ficha).
- **Tablet en vertical ≠ tablet en horizontal.** Una tablet en vertical es estrecha y alta, como un móvil grande: dos columnas lado a lado dejan fotos diminutas y textos apretados. Para composiciones que reparten fotos e información en columnas, usa la pantalla `split:` de `tailwind.config.ts` (tablet en horizontal desde 768 px y cualquier pantalla desde 1280 px) en lugar de `md:`, y da a la tablet en vertical su propia composición con `md:` (hoy, la ficha).
- Rejillas de producto: 2 columnas en móvil, 3 en tablet, 4 en escritorio; fotos en proporción 4:5. Mismo hueco en horizontal y vertical: 20 px, igual que el margen lateral en móvil (borde de pantalla y hueco entre fichas miden lo mismo), como un mosaico de fichas; en las páginas de categoría, desde 1280 px, 32 px en horizontal y 40 px en vertical para que las fichas respiren.
- **En escritorio, toda foto se ve entera sin hacer scroll**: nada de fotos de producto a media página de alto. Una foto sola se limita a la altura de la ventana (`h-[calc(100svh-var(--header)-…)]`); varias, en rejilla. En la home no hay fotos a sangre.

## 5. Componentes

- **Cabecera** (`layout/Navbar.tsx`): altura fija, **translúcida** (`.bar-glass` en `globals.css`): velo de arena al 62 % con desenfoque, así se separa del hueso y deja intuir borroso lo que pasa por debajo (a la manera de Polène). Sin desenfoque disponible o con «reducir transparencia», piedra sólida. Sin línea debajo. En la home, desde tablet, la portada sube bajo la cabecera. Desde 1280 px: las cuatro secciones a la izquierda y el logo, **puntadasbcn**, centrado (ver §11); a la derecha, **Encargar**, que lleva a `/contacto` (allí se explica el proceso y está el botón de WhatsApp). Desde 768 px va en texto; en móvil, como el texto no cabe junto al nombre, es el icono de un sobre de línea fina, que se abre, con un papel asomando, mientras estás en `/contacto` (ver §8) (entre 1280 y 1535 px los enlaces van más juntos para no pegarse al nombre). Por debajo de 1280 px (móvil y tablet), icono de menú a la izquierda (las cuatro secciones no caben junto al nombre centrado): tres líneas de 1 px que, al abrir, se convierten en la × que lo cierra (ver §8). Es un único botón: la cabecera se queda encima del menú abierto.
- **Menú a pantalla completa** (solo móvil y tablet): las cuatro categorías en lista (`categoryCovers` en `lib/categories.ts`): nombre en serif a `text-head` a la izquierda y una miniatura de su foto (4:5, 60 px; 80 px en tablet) a la derecha, para que el menú entero quepa en la pantalla de un móvil sin scroll; debajo, una lista en serif separada por espacio y los enlaces a WhatsApp e Instagram. Entra entero desde la izquierda (el lado del botón), también en tablet, bajo la cabecera, que no cambia, y el resto de la página queda inactivo (`inert`). Se cierra con la × de la cabecera, con Escape o al navegar.
- **Iconos:** siempre Font Awesome, en contorno (`free-regular-svg-icons`) salvo que no exista; marcas (WhatsApp, Instagram) de `free-brands-svg-icons`. Heredan el color del texto (carbón), nunca el color de la marca. Si un icono va sin texto, su enlace lleva `aria-label`. Excepción: los iconos de la cabecera (menú, que se convierte en la ×, y sobre) se dibujan a mano con línea de 1 px y esquinas rectas, porque los de Font Awesome gratis son más gruesos (≈ 2 px).
- **Botones** (uno por acción):
  - `.btn`: carbón plano, texto hueso en `.label`, 48 px de alto, esquinas rectas; hover a `--ink-soft` en 500 ms.
  - `.btn-outline`: solo un filo de 1 px que se rellena al pasar. Para acciones secundarias.
- **Enlaces** (`.link-line`): subrayado de 1 px que se dibuja de izquierda a derecha en 600 ms. También marca el filtro activo (`aria-current`).
- **Ficha de pieza** (`shop/ProductCard.tsx`, estilos `.product-card` en `globals.css`): foto (4:5) y nombre en serif **dentro del mismo panel de piedra**, con la categoría en `text-small` gris debajo (`showCategory={false}` dentro de una categoría). Sin borde, sombra ni esquinas redondeadas: la unidad la da el escalón de tono. Todas las fichas de una fila miden lo mismo. Responde siempre: con ratón, la ficha pasa a arena, la foto crece un 5 % en 500 ms y el nombre se subraya (el gris pasa a carbón por contraste); con el dedo, **el mismo efecto** (`data-pressed`, lo pone `layout/TouchPress.tsx`): se enciende al apoyar (tras 60 ms, para no encender fichas al empezar un scroll) o al soltar si fue un toque rápido, y se queda hasta que carga la ficha (como mucho 3 s); se cancela si el dedo se mueve más de 10 px, si es una pulsación larga (más de 0,5 s), si la página se desplaza o se oculta. Nunca hay dos fichas encendidas. Sin el velo oscuro que el navegador pone al tocar enlaces (`-webkit-tap-highlight-color: transparent`), y el hover solo en dispositivos con ratón (`hover: hover` y `pointer: fine`); con teclado, contorno de 1 px. Sin precio.
- **Footer** (`layout/Footer.tsx`): fondo piedra (un escalón de tono sobre el hueso) y compacto (en móvil no debe ocupar la pantalla entera). La frase con los logos de Instagram y WhatsApp debajo (Font Awesome, zona táctil de 44 px, `aria-label`), dos columnas de enlaces (Catálogo y Ayuda; en móvil solo Ayuda, sin título y en 2 × 2, porque el catálogo ya está en el menú de la cabecera) y, bajo una línea fina, la línea legal centrada en una sola línea (© Puntadas · Barcelona · Privacidad · Cookies; en móvil sin «Barcelona», que ya está en la frase). En móvil los huecos son más cortos que en desktop: el footer ronda el 40 % de la pantalla. Sin repetir el logo ni el número de teléfono.
- **Cabecera de página** (`ui/PageHeader.tsx`): título y entradilla.
- **Acordeón** (`ui/Accordion.tsx`): cada fila en un panel de piedra separado por espacio, signo +/− dibujado; preguntas frecuentes y detalles de la ficha.
- **Páginas de texto** (`ui/LegalPage.tsx`): título del apartado a la izquierda, texto a la derecha, separados por espacio.
- **Contacto:** siempre las constantes de `lib/constants.ts` (`WHATSAPP_URL`, `whatsappLink(mensaje)`, `INSTAGRAM_URL`). **El número de teléfono no se muestra nunca en la web**: siempre enlaces o botones que abren WhatsApp.

## 6. Vistas

| Vista | Estructura |
|---|---|
| Home | Hero: solo el titular (sin frase ni botones) y la **espiral de piezas** (`home/HeroSpiral.tsx`). El titular, a `text-head` como el resto de `h1`: nunca más grande que el logo. En móvil y tablet en vertical, el titular arriba y la espiral debajo, como una columna alta con 7 piezas por vuelta (tarjetas de 100 px en móvil y 150 en tablet). Desde `split:` el hero ocupa la pantalla bajo la cabecera: el titular arriba a la izquierda, en dos o tres líneas, y la espiral por detrás, achatada en un anillo ancho con todas las piezas en una vuelta, que sube de abajo a la izquierda hacia arriba a la derecha y deja libre la esquina del titular (radio hasta el 40 % del ancho; tarjetas del 17 % del alto de la ventana, entre 120 y 170 px). Tarjetas cuadradas y opacas del tono que se ve en la cabecera (arena al 62 % sobre hueso), con la foto aclarada y en `multiply` dentro, para que desaparezca su fondo de estudio; la de delante tapa a la de detrás, nunca se transparentan. Sin el nombre de la pieza: tocar cualquier pieza abre su ficha. Piezas: las destacadas (hasta 10, las más nuevas primero) y, si faltan, una de cada categoría por turnos hasta 10 (`getHeroProducts()` en `lib/catalog.ts`). Para elegirlas: fondo blanco y uniforme, silueta que se reconozca pequeña y sin la marca ✦. Sin sección de Novedades: las destacadas ya abren el carrusel → Qué hay en el taller (título y entradilla a la izquierda; a la derecha, las cuatro categorías como índice: nombre en serif a `text-head`, descripción y miniatura 4:5 a la derecha, como en el menú) → Con su nombre (personalización, sobre arena) → Así se hace un encargo (tres fotos iguales en 4:5: las telas del taller, la costura de cerca y la pieza terminada) → El taller (retrato y un solo párrafo) → Encarga la tuya (sobre arena: la Tote Pana abierta en un panel cuadrado, a su tamaño, y al lado título, una frase y WhatsApp). **Un solo tamaño por bloque**: nada de filas con fichas de tamaños distintos ni miniaturas metidas en el texto. Cada sección cuenta una cosa distinta: no repetir en una lo que ya dice otra (qué es → qué hay → con nombre → plazos y pago → quién cose → escribir) |
| Categoría | Barra → rejilla, igual en las cuatro categorías (sin foto de cabecera). Sin entradilla (su texto va en los metadatos de la página). La barra: en móvil, título a la izquierda y recuento + selector de tamaño a la derecha, con los filtros debajo (se deslizan de lado y, si no caben, se desvanecen en 40 px por el lado donde quedan más opciones, terminando justo en la línea del margen); desde tablet, el título solo para lectores de pantalla (la categoría ya se ve subrayada en la cabecera), filtros a la izquierda y recuento + selector a la derecha. Selector de tamaño (Font Awesome): «más piezas» (2 / 3 / 4 columnas) o «más grandes» (1 / 2 / 3). Al cambiar de tamaño o de subcategoría, las fichas visibles viajan a su nuevo sitio, las que sobran se desvanecen y las nuevas aparecen (View Transitions, 380 ms; sin soporte, reaparecen en cascada); al cambiar de tamaño, la primera pieza visible se mantiene en pantalla. Al llegar a la categoría, las 8 primeras fichas entran en cascada (sube 16 px y aparece, 400 ms, 40 ms entre cada una); al volver atrás desde una pieza no se repite. Al hacer scroll, nada. Contenido limitado a 1440 px y centrado |
| Ficha | Dos composiciones. **Con `split:`** (tablet en horizontal y escritorio): a la izquierda, las fotos. En escritorio (desde 1280 px), rejilla de dos columnas sin huecos (con un número impar, la primera, la de catálogo, ocupa todo el ancho en un panel de piedra limitado a la altura de la ventana, con la foto entera dentro); en tablet en horizontal la columna es estrecha y por parejas quedarían pequeñas, así que van de una en una, en paneles de piedra a todo el ancho de la columna y limitados a la altura de la ventana, con la foto entera dentro. A la derecha, columna fija con ruta, nombre con el icono de compartir a su derecha (contorno, sin texto; si no hay menú nativo, copia el enlace y avisa «Enlace copiado»), disponibilidad, descripción, "Encargar por WhatsApp", "Hacer una pregunta" y acordeón de detalles; "Más bolsos" debajo, sin la categoría en las tarjetas. El hueco junto a "Encargar por WhatsApp" se reserva para el corazón de favoritas (`MEJORAS.md`). **En móvil y tablet en vertical**: carrusel con contador arriba (fotos 4:5 en móvil; en tablet, a todo el ancho y con el alto justo para que debajo entren el nombre y el botón de encargar) y la información debajo; en la tablet, en dos columnas (ruta encima de ambas; nombre, disponibilidad y descripción a la izquierda; encargar, "Hacer una pregunta" y acordeón a la derecha, a la altura del nombre). En móvil, "Encargar por WhatsApp" es un único botón carbón a todo el ancho, fijo abajo y sin velo (`shop/OrderButton.tsx`): se queda mientras ves la pieza y baja y se esconde (400 ms) al llegar a "Más bolsos", porque ahí parecería que encarga la tarjeta que tienes delante; al volver hacia arriba, reaparece. Sin "Más bolsos", se esconde al llegar al footer. Desde tablet está en su sitio de la columna y no se esconde. Entrada al llegar: fundido de la foto y cascada corta de la información (ver §8). **Fotos a pantalla completa** (`shop/PhotoViewer.tsx`): al tocar cualquier foto se abre un visor sobre piedra, con la foto entera y a toda su resolución (se pide solo al abrirlo); contador arriba a la izquierda y × a la derecha, flechas a los lados solo con ratón. Se pasa de foto deslizando o con las flechas del teclado; se amplía ×2,5 con un clic (la foto sigue al cursor) o con doble toque (y se arrastra con el dedo); se cierra con la ×, Escape, el botón Atrás o arrastrando la foto hacia abajo. Al cerrar, el carrusel se queda en la última foto vista |
| El taller | Retrato a la izquierda (cabe entero en pantalla) y título, entradilla y texto a la derecha; debajo, "Cómo se hace" en tres fotos |
| Contacto | Pensada para escribir desde la primera pantalla. Desde 1024 px, portada partida: a la izquierda título, entradilla, "Escribir por WhatsApp" (único canal de encargo: aquí no se ofrece Instagram) y debajo los **motivos** (Encargar una pieza · Ponerle un nombre · Una idea tuya · Ya tengo un pedido): filas de piedra con miniatura 4:5, nombre en serif y flecha (nota solo donde el nombre no se explica solo: «Una idea tuya»), que abren WhatsApp con el mensaje ya escrito (misma respuesta que la ficha de pieza: reutilizan `.product-card`). A la derecha, la foto real del capazo en la playa (`images/contacto/capazo-playa.webp`), entera en pantalla y con deriva lenta. En móvil y tablet, una columna: texto y botón, foto (4:5 en móvil, 3:2 en tablet) y motivos → Antes de escribir (sobre arena: precio, pago, envío, respuesta y "Más preguntas frecuentes") → Cómo es un encargo (título a la izquierda, pasos a la derecha, solo el nombre y lo que tarda cada uno: precio, pago y envío ya se cuentan justo encima y no se repiten). Los pasos salen de `lib/order.ts`, los mismos que en la home, que sí lleva el texto de cada uno |
| Reseña del cliente (`/opinion/<token>`) | Solo se llega con el enlace que mandamos por WhatsApp. La reseña es de la marca, no de una pieza: no se nombra ninguna, y la foto es solo de ambiente. Formulario con los campos grandes del panel (`.panel-*`), en este orden: nombre y apellido (se publica solo la inicial), texto, estrellas, foto opcional, permiso y enviar. En móvil y tablet, la foto del capazo en la playa en miniatura junto al título; desde 1024 px, grande y fija a la izquierda. Los avisos salen bajo cada campo, en carbón y peso 500 (sin rojo). Al enviar, la misma página da las gracias |
| FAQ, devoluciones, privacidad, cookies | Plantillas de texto con acordeón o apartados |

Lo que el diseño pide a la base de datos (fase 2): `cutout_image` (recorte con fondo blanco), `lifestyle_images[]`, `alt` por imagen, `is_featured` / orden de las destacadas (abren la espiral de la portada; ver `getHeroProducts()` en `lib/catalog.ts`), `personalizable` y `materials`. Las portadas de categoría pasarían a la tabla `categories`.

## 7. Fotografía

- **Catálogo:** fondo blanco, de frente, con aire alrededor; la web lo funde con la piedra. Mismo encuadre y luz en todas.
- **Detalle:** de cerca, sin fondo blanco forzado, con la luz igualada a la foto principal (prompt con foto de referencia, ver historial).
- **Contexto:** taller, telas, terraza. Evitar escenas generadas por IA presentadas como reales. La home no usa ninguna foto de ambiente a sangre: la antigua portada (`Portada.webp`, correas colgadas) estaba retocada con IA y tenía poca calidad, y se retiró. Hasta que haya una foto real del taller con calidad, la portada es una espiral de piezas de catálogo.
- Sin la marca ✦ de Gemini y revisando que la etiqueta "puntadasbcn · Hecho a mano" no salga deformada.
- Webp ≤ 300 KB, siempre `next/image` con `sizes` y `alt` en castellano.

## 8. Movimiento

Solo `transform` y `opacity`; con `prefers-reduced-motion` o sin JavaScript todo se ve desde el inicio.

- **Zoom lento** de las fotos al pasar: `.img-zoom` dentro de un `.group`, `scale(1.03)` en 700 ms `ease-out` (portadas de categoría, menú). Las fichas de pieza tienen su propia respuesta, más clara (ver §5).
- **Entradas** con `data-reveal` (sube 20 px y aparece), escalonadas con `style={{ '--delay': '80ms' }}`; las activa `RevealObserver`.
- **Entrada de la ficha:** solo al llegar, nada al hacer scroll. La foto aparece con un fundido de opacidad (`.photo-enter`, 600 ms, en el contenedor de la galería y nunca en la capa `.blend`) y la información sube 16 px en tres tiempos (`.info-enter`, 500 ms): ruta y nombre; disponibilidad y descripción (80 ms); encargar, aviso de precio y acordeón (160 ms). En el móvil, el botón fijo de encargar no se anima, ni ningún contenedor suyo: con un `transform`, se colocaría respecto al contenedor y no a la pantalla.
- **Visor de fotos:** aparece con un fundido de 250 ms (`.viewer-enter`); al arrastrar hacia abajo, la foto sigue al dedo y el visor se aclara, y si no llega a 110 px vuelve a su sitio (350 ms).
- **Cabecera:** fija y translúcida; no cambia de tamaño ni de fondo al hacer scroll.
- **Menú (móvil y tablet):** el icono pasa de tres líneas a × en dos tiempos (`.menu-icon` en `globals.css`). Al abrir, las líneas de fuera se juntan en el centro mientras la del medio se recoge hacia dentro, y después giran ±45° (unos 500 ms en total). Al cerrar, al revés: primero se deshace el giro y luego se separan. El panel entra entero desde la izquierda y frena suave (`.site-menu`, 550 ms, a la vez que el icono); al cerrar sale por el mismo lado, más rápido y acelerando (350 ms). Un solo movimiento: sin fundido y sin cascada en las secciones. Con movimiento reducido, el cambio es instantáneo.
- **Sobre de «Encargar» (móvil):** cerrado es el sobre de siempre. Al abrir, una copia de la V se voltea hacia arriba sobre el borde superior (la solapa, `.envelope-icon`, 450 ms) y, cuando ya ha pasado la mitad del giro, asoma un papel por la V de siempre, que hace de boca del bolsillo: sube 4 px (380 ms), por delante de la solapa y por detrás de la boca y las diagonales, como en un sobre de verdad. Es el único relleno del icono: una hoja en el tono hueso del fondo, que tapa las líneas de detrás. Al cerrar, al revés: el papel baja y se va, y después se cierra la solapa. El sobre está abierto mientras estás en `/contacto` y se cierra al salir. Empieza a abrirse en el mismo toque, sin esperar a que cargue la página; si entras directamente a `/contacto`, aparece ya abierto. Con movimiento reducido, sin animación.
- **Deriva muy lenta** (`.drift`): la foto del cierre de la home y la de la portada de contacto.
- **Espiral de la portada** (`home/InfiniteSpiral.tsx`, el Infinite Spiral de React Bits adaptado): gira sola y despacio (0,25 piezas por segundo) y también con el scroll; se para con el ratón encima y se arrastra en vertical solo con ratón (con el dedo, el gesto vertical baja por la página). Pulsar una pieza abre su ficha; arrastrar, no. La pieza de delante, más grande (×1,2 en móvil y tablet en vertical, ×1,45 desde `split:`). Es una excepción a «solo `transform` y `opacity`»: las piezas que van por detrás del anillo se desenfocan (hasta 3 px), como con una cámara, y las de los extremos se desvanecen. Entrada: invisible hasta el primer fotograma (si no, se verían las fotos amontonadas) y un fundido de 700 ms. Con movimiento reducido no gira sola ni con el scroll (se puede arrastrar); sin JavaScript, una fila normal de fotos con desplazamiento nativo.

## 9. Voz

Castellano, tuteo, frases cortas. Se habla de telas, costuras, plazos y cómo se encarga. Sin superlativos ("increíble", "el mejor", "exclusivo"). Los botones dicen lo que hacen: "Encargar por WhatsApp", "Ver la colección", "Pedirla con «Vera»".

## 10. Revisión

```bash
node .claude/skills/design-taste-frontend/scripts/inspect.mjs http://localhost:3000/<ruta> --allow palette-cream
```

La regla `palette-cream` se permite a propósito (el fondo hueso es parte de esta identidad). `micro-label` no: si salta, es un fallo que hay que arreglar. `hairline` saltará con las líneas finas que permite §3 (por ejemplo la del footer): revisa que cada una cumpla esas reglas; si sale alguna que no, sobra. En páginas de texto (FAQ, legales, contacto) el inspector pedirá fotos y un elemento dominante: no aplica. El aviso de "focal point" en el hero viene de que el nombre de la marca sea lo más grande, que es una decisión de marca.

Si cambias `tailwind.config.ts`, **reinicia `npm run dev`**: la configuración no se recarga sola.

## 11. Logo

Nace de la etiqueta que llevan los bolsos, redibujado en vectores (las versiones anteriores estaban hechas con IA y no se usan). Los trazados viven en un solo sitio, `src/lib/brand.ts`: de ahí salen la cabecera (`components/ui/Wordmark.tsx`) y todos los archivos de `marca/` (`node marca/generar.mjs`, ver `marca/README.md`). Nunca se escribe con una fuente ni se retoca a mano.

- **La palabra, «puntadasbcn»:** Cormorant Garamond 600 en minúsculas, espaciado +15/1000, convertida en trazados. Es el logo de la web: sola, sin monograma, en la cabecera.
- **El monograma:** una P hecha con una aguja (el palo, con su ojo) y un hilo (la panza, una vuelta y una cola de firma por debajo). La cola va abajo a propósito: si sale a media altura, se lee R. Se usa en etiquetas y bordados; en la web, por ahora, no. Mínimo 40 px o 15 mm de ancho: más pequeño, la aguja y el hilo se empastan.
- **Versiones:** palabra sola · monograma solo · horizontal (monograma a la izquierda y la línea base de la palabra apoyada en el bucle del hilo) · apilada (monograma, palabra y «HECHO A MANO» en DM Sans 500 mayúsculas; solo en etiquetas).
- **Una sola tinta,** sin degradados, sombras ni contornos: carbón (`#1C1B1A`) en la web, marrón (`#4A3428`, el de las etiquetas cosidas) en etiquetas, blanco sobre fondos oscuros.
- **Aire alrededor:** como mínimo la altura de la «x» de la palabra por cada lado. No se estira, no se inclina y no se cambia el espaciado.
- **Etiquetas** (las fabrica un proveedor; catálogo con todas en `marca/Catálogo de etiquetas Puntadas.pdf`):
  - **Plegada** (*loop fold*), la más usada: una tira de dos cuadrados de 25 × 25 mm que se dobla por el borde de la pieza y se cose en la costura (66 × 25 mm desplegada, con 8 mm de costura por extremo). Delante, la P; detrás, «HECHO A MANO» (1A), «hecho a mano» en cursiva de Cormorant (1B) o «puntadasbcn» (1C). La 1D lleva delante la P con el nombre debajo.
  - **Planas:** clásica 5 × 3 cm y grande 7 × 4 cm (apiladas), alargada 6 × 2 cm (horizontal), pequeña 4 × 1,5 cm (palabra) y cuadrada 2,5 × 2,5 cm (monograma).
  - Tela cruda con tinta marrón (la de siempre); también blanco con negro y marrón con crudo.
- **Iconos de la web y redes:** el monograma en marrón sobre crudo (`#EEE5D5`).
  - **Pestaña del navegador** (`public/favicon.ico` e `icon.svg`): en **círculo**, como la foto de Instagram. Es la única excepción a las esquinas rectas: en barras oscuras un cuadrado crema pesa demasiado. Por debajo de 40 px va sin el ojo y con la aguja y el hilo más gruesos, como en el bordado.
  - **Pantalla de inicio del móvil** (`apple-touch-icon.png`) y **logo del JSON-LD** (`logo.png`): cuadrados y sin transparencias. iOS pone sus propias esquinas y pinta de negro lo transparente; buscadores y redes recortan el logo a su manera.
  - **Foto de perfil de Instagram** (`marca/redes/`): cuadrada; Instagram la recorta en círculo. Se generan con `node marca/generar.mjs`; no se editan a mano.
- **Bordado:** el monograma, sin el ojo de la aguja y con el hilo de 1,1 mm en cualquier tamaño (3, 4,5 y 6 cm). La palabra tiene trazos muy finos: solo se borda a 15 cm o más.
