# Marca de Puntadas

Logos, etiquetas y bordados de la marca. Todo se genera desde los trazados de `src/lib/brand.ts`, que es también lo que pinta la cabecera de la web: si el logo cambia, cambia en un solo sitio. Cómo se usa el logo: `DESIGN.md` §11.

| Carpeta / archivo | Qué es | Para quién |
| --- | --- | --- |
| `Catálogo de etiquetas Puntadas.pdf` | Todas las etiquetas, una vez cada una: modelos, variantes, medidas y qué pedir (en castellano e inglés) | Conchi, para elegir y enviar al proveedor |
| `etiquetas/` | El diseño de cada etiqueta a tamaño real (SVG en milímetros, sin fondo), en tinta marrón, negra y cruda | El proveedor que las fabrica |
| `bordado/` | El monograma para bordar (3, 4,5 y 6 cm) y la palabra a 15 cm | Un taller de bordado, o el programa de la máquina de bordar |
| `logo/` | Palabra, monograma, horizontal y apilado, en negro, marrón y blanco | Redes, imprenta, cualquier uso fuera de la web |
| `redes/` | Foto de perfil de Instagram (1080 × 1080, PNG para subir y SVG): monograma solo (la buena, se lee a 110 px) o monograma con la palabra, en crudo con marrón o marrón con crudo | Instagram y otras redes |
| `../public/` (`favicon.ico`, `icon.svg`, `apple-touch-icon.png`, `logo.png`) | Iconos de la web: pestaña del navegador, pantalla de inicio del móvil y logo para buscadores | La web |
| `catalogo-etiquetas.html` | La página de la que sale el PDF | Se regenera; se puede abrir en el navegador |

## Etiquetas

- **Modelo 1 · plegada** (*loop fold*): una tira de dos cuadrados de 25 × 25 mm que se dobla por el borde de la pieza y se cose en la costura. Desplegada mide 66 × 25 mm (8 mm de costura en cada extremo). Variantes: 1A la P y «HECHO A MANO», 1B la P y «hecho a mano» en cursiva, 1C la P y «puntadasbcn», 1D la P con el nombre y «HECHO A MANO».
- **Modelo 2 · planas**: 2A clásica 50 × 30, 2B grande 70 × 40, 2C alargada 60 × 20, 2D pequeña 40 × 15 y 2E cuadrada 25 × 25 mm (medidas finales).
- Cada diseño, en tres tintas: marrón (tela cruda, la de siempre), negro (tela blanca) y crudo (tela marrón). Los archivos llevan solo el dibujo: el color de la tela se pide aparte.
- Para añadir un modelo o una variante: `FOLDED`, `FLAT` y `FACES` en `generar.mjs`.

Los archivos de bordado son dibujos vectoriales, no puntadas: la máquina necesita su propio formato (PES, DST…). Los convierte el taller, o el programa de la máquina; con Inkscape se puede hacer gratis con la extensión Ink/Stitch.

## Regenerar

```bash
node marca/generar.mjs
```

Necesita Node 22.6 o superior (lee el `.ts` directamente) y Chrome o Edge para el PDF (el catálogo carga Cormorant y DM Sans de Google Fonts, así que hace falta conexión).

## Cambiar el logo

Los trazados de `brand.ts` salen de convertir texto en curvas, no se escriben a mano:

- **Palabra:** «puntadasbcn» en Cormorant Garamond 600, espaciado +15/1000, a cuerpo 100.
- **Textos de etiqueta:** «HECHO A MANO», «HECHO» y «A MANO» en DM Sans 500 (+180/1000); «hecho» y «a mano» en Cormorant Garamond 600 itálica (+10/1000).
- Las dos fuentes tienen licencia OFL, que permite usarlas en un logo. Se convirtieron con opentype.js (desde las fuentes estáticas `woff` de Fontsource), guardando comandos relativos con un decimal y la línea base en y = 0.
- **Monograma:** dibujado a mano sobre la etiqueta de los bolsos. La aguja es una forma rellena con su ojo (dos subtrazados, `evenodd`); el hilo, un solo trazo con puntas redondas.
