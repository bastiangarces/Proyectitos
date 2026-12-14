# Design

<!-- Gama Singles: sistema visual. Fuente de verdad de la marca: PRODUCT.md → Brand Commitments. -->

## Mundo: "La mesa del coleccionista"

La tienda se ve como lo que el dueño ya muestra en Instagram. La carta en toploader es la protagonista,
se fotografía en la mano o sobre el escritorio, y lleva su precio escrito en grande como en una feria
de cartas. El sitio no imita un marketplace ni un SaaS: es la mesa de un vendedor con sus mejores
cartas a la vista.

Cómo se derivó (el lanzador `concept-seed` no tenía permisos en esta sesión: `seed: none (unavailable)`):

- Rut de la categoría: (a) un marketplace blanco con tarjetas grises y (b) su opuesto predecible, un
  fondo negro con neón y "holo" por todas partes.
- Candidatos del mundo del coleccionista, ordenados por resonancia: 1) la notación de colección de la
  carta (`199/165`, set, rareza); 2) el toploader y la etiqueta de precio de feria; 3) la carpeta de 9
  bolsillos; 4) el foil holográfico; 5) las destacadas de Instagram del propio dueño; 6) el sobre
  (booster) con sus bordes sellados; 7) la lista de precios impresa de una tienda de barrio.
- Elegido: 1 + 2 + 4 juntos. Las cartas van sueltas sobre la mesa crema de la marca, con el precio
  grande en la tinta de la marca. Los pasos de compra se numeran en notación de colección (`1/3`). El
  foil holográfico, con el degradado del logo, aparece solo cuando el visitante toca o apunta una carta.
- Descartado: la carpeta de 9 bolsillos como estructura de página, porque aprieta las fotos verticales
  4:5 en una grilla de 3×3 y las achica en el celular, y la carta manda.

## Escena física → claro u oscuro

Alguien en el celular, de día, recién salido de Instagram, mirando fotos de cartas sobre follaje verde
o madera. Por eso el fondo es claro: es la crema del logo, y las fotos con verde y madera resaltan sobre
ella. El azul marino de la marca ocupa campos completos (Cómo comprar, Envíos y el footer) para que la
página no sea "crema con un acento".

## Tokens

| Rol | Token | Valor | Uso |
|---|---|---|---|
| Fondo | `--crema` | `#F4F3EE` | Fondo de la tienda (igual al fondo del logo) |
| Superficie | `--crema-2` | `#EAE8E0` | Skeletons, inputs y zonas hundidas |
| Tinta | `--tinta` | `#1B1F3C` | Texto, precios y campos navy |
| Tinta suave | `--tinta-2` | `#4A4D66` | Texto secundario (7,3:1 sobre crema) |
| Violeta | `--violeta` | `#8F52E8` | Inicio del degradado |
| Rosado | `--rosa` | `#F062AE` | Centro del degradado |
| Naranjo | `--naranjo` | `#FD8054` | Fin del degradado |
| Índigo | `--indigo` | `#6C4EFC` | La barrita del logo: links, foco y selección |
| Degradado | `--foil` | `linear-gradient(90deg, #8F52E8, #F062AE 55%, #FD8054)` | Solo: CTA principal, foil de las cartas, barrita bajo el título y el botón flotante |
| Sobre navy | `--crema-sobre-tinta` | `#F4F3EE` / `#B9BBD0` (secundario) | Texto en campos navy |
| Peligro | `--rojo` | `#C8323C` | Errores del panel |
| Éxito | `--verde` | `#1F7A4D` | Confirmaciones del panel |

- No hay texto con degradado (craft-floor). El degradado del wordmark vive en el logo real, que es una imagen.
- La sombra va con desplazamiento y blur, teñida de tinta: `0 12px 28px -12px rgb(27 31 60 / .35)`.

## Tipografía

- **Poppins** (la del logo), autoalojada con `@fontsource/poppins` en 400, 500, 600, 700 y 800. Es una
  sola familia, como la marca.
- Display: 800, con tracking de −0,035em y `text-wrap: balance`. Precios en 800 con `tabular-nums`.
- Escala (móvil → escritorio): display 2,5 → 5rem · h2 1,75 → 2,75rem · título de carta 1rem → 1,0625rem
  (600) · cuerpo 1rem/1,55 · pequeño 0,875rem.
- Nada en mayúsculas, sin eyebrows y sin "→" en los botones.

## Composición

- **Tienda (Persuade):** encabezado mínimo (logo + Instagram) → la frase principal "Cartas sueltas, en
  mano." con la bio real → la barra de búsqueda y orden (sticky) → la grilla de cartas. En escritorio, la
  carta más nueva ocupa 2×2 ("recién publicada") y el resto se ordena en 3 o 4 columnas. → Campo navy
  "Cómo comprar" (1/3 · 2/3 · 3/3) → "Envíos a todo Chile" → footer navy.
- **Tarjeta de carta:** la foto 4:5 con radio de 14 px (el radio de un toploader), sin caja ni borde
  alrededor. Debajo, el título (600), la primera línea de la descripción, el precio grande y el botón
  "Consultar por WhatsApp" de ancho completo, con 48 px de alto.
- **Detalle:** la foto grande (a la izquierda en escritorio, arriba en móvil), el título, la descripción
  completa, el precio, el CTA con el degradado y "Cómo comprar" en corto.
- **Panel (Operate):** encabezado navy con el logo en círculo crema, "Cerrar sesión" y el resto con
  controles estándar. **Movimiento distintivo:** mientras se llena el formulario, al lado (o debajo en
  móvil) se ve una vista previa en vivo de la carta tal como aparecerá en la tienda, incluido el mensaje de
  WhatsApp que recibirá el dueño.

## Movimiento

- Un solo momento propio: el **foil**. Al apuntar una carta con el mouse (`hover:hover` y
  `pointer:fine`), la foto se inclina hasta 7° y un brillo con el degradado de la marca
  (`mix-blend-mode: soft-light`) sigue al puntero. En pantallas táctiles no hay giroscopio, porque iOS
  pide permiso y molesta.
- Botón flotante de WhatsApp: entra con escala y opacidad en 420 ms, con ease-out exponencial.
- Con `prefers-reduced-motion: reduce` no hay inclinación, brillo ni entrada.

## Estados

- **Carga:** skeletons con la forma exacta de la tarjeta (foto 4:5 + 3 líneas + botón).
- **Vacío:** "Todavía no hay cartas publicadas." + "Las novedades salen primero en Instagram" + enlace.
- **Error:** "No pudimos cargar el catálogo." + Reintentar. Nunca se ve como el estado vacío.
- **Búsqueda sin resultados:** "No encontramos «q»." + "Ver todas las cartas" + consultar por WhatsApp.
- **Placeholders del dueño:** un recuadro punteado con la etiqueta "Por completar" sobre fondo navy
  suave. Se ven a propósito, para que el dueño sepa qué llenar.

## Assets

- `public/brand/gama-wordmark.png`: recortado del logo real (captura de Instagram, 702 px). Provisorio
  hasta tener el archivo original.
- `public/brand/gama-avatar.png`: el círculo crema completo, para el favicon, el icono y el panel.
- Ícono de WhatsApp: SVG oficial (un solo path), usado como enlace funcional al servicio.
