# Futuras mejoras

Ideas valoradas y aparcadas. Cuando se haga una, se borra de aquí (y se documenta donde toque: `DESIGN.md`, `CLAUDE.md`…).

---

## Favoritos

**Qué:** un corazón para guardar piezas, como en Polène, que acaba en WhatsApp en vez de en una cesta.

**Cómo (decidido):**
- Se guardan en el navegador del cliente (`localStorage`), **no en Supabase**. Los clientes no tienen cuenta; guardarlo en la base de datos obligaría a registrarse o a crear identidades anónimas, y la web dejaría de cumplir lo que dice la política de privacidad (que no recoge datos personales). Al ser algo que pide el propio usuario, no hace falta banner de cookies.
- Piezas:
  1. Corazón en `ProductCard` y en la ficha (`/product/[id]`).
  2. Corazón con el número de favoritas a la derecha de la cabecera, junto a «Encargar». En móvil sí cabe (es un icono).
  3. Página `/favoritas` con las piezas guardadas y un botón «Preguntar por estas piezas» que abre WhatsApp con el mensaje escrito, nombrando cada pieza con su enlace (`whatsappLink()` de `lib/constants.ts`). Sin indexar (`robots: noindex`), fuera del sitemap.
- Las piezas guardadas que ya no existan en el catálogo se descartan sin avisar.

**Límite conocido:** el navegador interno de Instagram guarda los datos aparte de Safari/Chrome. Quien guarde favoritas dentro de Instagram no las verá al abrir la web en Safari. Sin cuentas no tiene arreglo.

**Extra opcional (requiere migración):** contar de forma anónima cuántas veces se guarda cada pieza (tabla solo de inserción, sin datos del cliente) para que la propietaria vea en el panel qué piezas gustan más.
