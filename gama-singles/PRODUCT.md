# Product

<!-- impeccable:product-schema 1 -->

> Fuente: el brief del dueño (`prompt-gama-singles.md`), capturas de su Instagram y el diseño aprobado en
> `docs/superpowers/specs/2026-12-14-gama-singles-design.md`. El dueño pidió trabajo autónomo, sin
> preguntas. Los datos marcados *(inferido)* salen de las capturas y no fueron confirmados uno por uno.

## Platform

web

## Stack

Next.js (App Router) + TypeScript. Datos intercambiables: archivos locales en desarrollo y Supabase
(Postgres + Storage) en producción, desplegado en Vercel. Confirmado por el dueño ("empieza de cero
con lo intercambiable").

## Users

- **Comprador/a coleccionista (primario).** Llega desde Instagram (@gamasingles), casi siempre en el
  celular, desde un post, una historia o la bio. Quiere ver qué cartas hay disponibles, cuánto cuestan y en qué
  estado e idioma están. Cuando una le interesa, escribe por WhatsApp para cerrar la compra. Conoce el
  vocabulario del TCG: NM, toploader, set, número de colección, GX, ex.
- **El dueño (secundario, panel).** Vende desde Santiago. Publica cartas desde el celular, a veces con
  una mano mientras sostiene la carta para la foto. Necesita subir foto, título, descripción y precio
  en menos de un minuto, y editar o borrar cuando una se vende.

## Product Purpose

Una vitrina de cartas Pokémon sueltas ("singles") en venta. No tiene carrito ni pago online: la compra
se cierra por WhatsApp con el dueño (+56 9 8127 3047). Existe porque hoy el stock está repartido entre
posts y una destacada de Instagram, y cada venta parte con un "¿qué tienes?" por DM.

Hay éxito cuando un comprador encuentra una carta y abre WhatsApp con el mensaje ya escrito ("Me interesa la
carta X a $Y"), y cuando el dueño publica una carta nueva sin ayuda.

## Positioning

Es una tienda chica de una persona, con cartas reales fotografiadas por el propio vendedor: en toploader,
sostenidas frente a follaje o sobre su escritorio con figuras impresas en 3D. La foto propia es la
prueba de que la carta existe y está en sus manos. Un marketplace genérico o una tienda con imágenes de stock
no puede copiar eso.

## Operating Context

- El tráfico entra desde Instagram en el celular, con 4G y a veces con señal mala. Por eso el sitio es mobile-first.
- La conversación de compra pasa a WhatsApp, donde se acuerdan el pago y el envío.
- Las destacadas de Instagram estructuran la oferta: Disponibles ✅ · Vendidas 🧾 · Envíos 🚚 · Comprar 🛒.
- El dueño administra desde `/gamaadmin`, una ruta sin enlace público y con login.

## Capabilities and Constraints

- Catálogo público: foto (4:5), título, descripción, precio en CLP (`$12.990`) y un botón de WhatsApp
  por carta. Detalle en `/carta/[id]`. Búsqueda por título y orden por novedad o precio.
- Secciones "Cómo comprar" (escribes por WhatsApp → acuerdas el pago → envío) y "Envíos a todo Chile".
- Botón flotante de WhatsApp en todas las páginas públicas.
- Panel: login con usuario y contraseña. Crear, editar y eliminar cartas con exactamente 4 campos (imagen, título,
  descripción y precio).
- Idioma español de Chile y moneda CLP sin decimales.
- **Sin definir:** courier, plazos y costos de envío. Se muestran como placeholders marcados
  `[Completar: …]` y no se inventan.
- **Fuera de alcance:** carrito, pagos, estado "vendida" y cuentas de clientes.

## Brand Commitments

- Nombre: **Gama Singles**. Nombre de perfil: "Gama | Pokémon TCG Singles Chile", con base en Santiago.
- Bio de Instagram: "Tienda de artículos de colección · Singles Pokémon TCG 🇨🇱 · Venta de cartas inglés
  y español · NM · Envíos a todo Chile · Escríbeme por DM para comprar".
- Logo: wordmark "gama" en minúsculas con degradado horizontal violeta → rosado → naranjo, "singles"
  en azul marino debajo y una barrita violeta. Los colores se midieron en el logo real: `#8F52E8` → `#F062AE`
  → `#FD8054`, azul marino `#1B1F3C`, crema `#F4F3EE` y barrita `#6C4EFC`. La tipografía es Poppins *(inferido de
  la forma de las letras)*.
- **El degradado del logo es la firma de la marca.** Se usa con intención (wordmark, momentos clave,
  foil de las cartas y CTA principal) y nunca como fondo genérico.
- Formato de los títulos de los posts: emoji del tipo + nombre + número/colección + set + idioma con
  bandera + condición. Ejemplo: "🔥 Charizard ex #199 · Scarlet & Violet 151 · 🇪🇸 Español · NM".
- Voz: cercana, directa y en primera persona del vendedor ("Escríbeme por DM"). Español chileno sin
  exagerar los modismos.
- Prohibido usar logos oficiales de Pokémon o Nintendo, o personajes, como mascota o marca. Las fotos
  de cartas que sube el dueño sí se muestran.

## Evidence on Hand

- Logo: recorte de 702 px de una captura del perfil (`public/brand/`). El archivo original está pendiente.
- 3 fotos reales de cartas, recortadas de capturas: Charizard GX 9/68 (Hidden Fates), Charizard ex #199
  (SV 151) y Moltres, Zapdos & Articuno GX 44/68 (Hidden Fates). Se usan solo como demo local.
- Perfil: 19 publicaciones y ~1.075 seguidores (diciembre 2026). **No** se usan como prueba social en el
  sitio.
- **No hay** testimonios, reseñas, cifras de ventas, datos de envío ni precios reales. No se inventan.

## Product Principles

1. **La carta manda.** La foto del dueño es el producto y la prueba. Nada la recorta mal ni la tapa.
2. **Un toque a WhatsApp.** Desde cualquier carta, el camino a escribirle al vendedor es inmediato y llega
   con el contexto ya escrito.
3. **Honestidad de tienda chica.** No hay cifras, testimonios ni urgencias inventadas. Un error no se disfraza
   de catálogo vacío.
4. **El dueño publica solo.** El panel se entiende sin manual y funciona con una mano en el celular.

## Accessibility & Inclusion

WCAG 2.1 AA: contraste AA, navegación completa por teclado, foco visible, áreas táctiles ≥ 48 px en
las acciones principales y respeto a `prefers-reduced-motion`.
