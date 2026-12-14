# Gama Singles: tienda web. Diseño

Fecha: 2026-12-14 · Estado: borrador para aprobación

## 1. Intención

Gama Singles vende cartas Pokémon sueltas desde Instagram (@gamasingles, Santiago). Hoy
el stock disponible está repartido entre posts y una destacada "Disponibles", y la venta
se cierra por DM. El sitio busca que quien llega desde Instagram en el celular vea todo el
stock en un solo lugar y escriba por WhatsApp (+56 9 8127 3047) con la carta ya
identificada. El dueño tiene que poder publicar una carta desde el celular en menos de un minuto.

## 2. Objetivos, no-objetivos y anti-objetivos

**Objetivos**
- Una vitrina pública (`/`) con las cartas disponibles: foto 4:5, título, descripción,
  precio en CLP (`$12.990`) y un botón de WhatsApp por carta con el mensaje prellenado.
- El detalle de cada carta en `/carta/[id]`, que también se puede compartir por link.
- Buscador por título y orden por novedad o precio.
- Las secciones "Cómo comprar" y "Envíos a todo Chile", esta última con placeholders marcados.
- Un botón flotante de WhatsApp en todas las páginas públicas.
- Un panel `/gamaadmin` con login, alta, edición y eliminación de cartas, y subida de imagen.

**No-objetivos**
- Carrito, pago online, stock por cantidad, cuentas de clientes, multi-idioma o blog.
- Estado "vendida" o archivo de vendidas: el prompt pide exactamente 4 campos. Queda anotado
  como posible siguiente paso, porque Instagram sí tiene la destacada "Vendidas".

**Anti-objetivos** (cosas que harían fracasar el sitio aunque funcione)
- Que parezca plantilla o SaaS: gradiente morado de fondo, tarjetas blancas con borde gris o sparkles.
- Que recorte o tape las fotos del dueño, que son su identidad.
- Que un error de carga se vea como "catálogo vacío".
- Que las credenciales lleguen al repo o al historial de git.
- Que se usen logos o personajes de Pokémon/Nintendo como marca.

## 3. Marca, medida en el material que entregó el dueño

El logo se recortó de una captura del perfil de Instagram (702×702 px). Es el logo real
pero en raster: sirve mientras tanto, y el archivo original (SVG/PNG grande) sigue pendiente.

| Token | Medido | Nota |
|---|---|---|
| Violeta (inicio del degradado) | `#8F52E8` | La "g" |
| Rosado (centro) | `#F062AE` | Entre "a" y "m" |
| Naranjo (fin) | `#FD8054` | La última "a" |
| Azul marino | `#1B1F3C` | "singles" |
| Crema | `#F4F3EE` | Fondo del logo |
| Barrita | `#6C4EFC` | Subrayado de "singles" |

- Tipografía del logo: Poppins (Bold en "gama", SemiBold en "singles"), con la "a" de un solo piso.
- Las destacadas de Instagram son círculos crema con íconos de línea en degradado (cartas,
  check, camión, carro). Es un recurso de marca reutilizable.
- Fotos: cartas en toploader, sostenidas con la mano frente a follaje o sobre un escritorio de
  madera con figuras 3D. Son verticales, de aproximadamente 3:4 en origen, y se muestran en 4:5 con `cover` centrado.
- El mundo visual concreto lo define `/impeccable shape` en `DESIGN.md`. Este documento solo
  fija las restricciones.

## 4. Enfoques considerados

1. **Next.js (App Router) + capa de datos intercambiable: archivos en local y Supabase en
   producción.** ← **Elegido.** El dueño no tiene cuentas todavía, así que en local se puede
   probar todo sin servicios externos (y yo puedo correrlo y capturarlo). En producción basta
   con crear cuentas gratuitas de Supabase y Vercel y pegar variables de entorno. Supabase
   entrega Postgres y Storage en un solo proveedor.
2. Next.js + Vercel Postgres (Neon) + Vercel Blob. Funciona igual de bien, pero son dos
   integraciones de marketplace en vez de una y no mejora nada para este caso.
3. Sitio estático + CMS headless (Decap, Sanity). Descartado porque no cumple con un `/gamaadmin`
   propio con usuario y contraseña ni con la publicación inmediata sin rebuild.

## 5. Arquitectura

```
gama-singles/
  app/
    (tienda)/page.tsx            catálogo (server component, datos frescos)
    (tienda)/carta/[id]/page.tsx detalle
    (tienda)/layout.tsx          header, footer y botón flotante de WhatsApp
    gamaadmin/                   login, lista, nueva y editar (noindex)
    api/admin/*                  route handlers de escritura (validan la sesión)
    api/img/[...key]/route.ts    sirve imágenes en modo local
    robots.ts, sitemap.ts
  lib/
    format.ts        formatCLP, parsePrice
    whatsapp.ts      buildCardLink, GLOBAL_LINK
    auth/            verifyCredentials, session (sign/verify), rateLimit
    data/            CardRepository (interfaz) + localRepo + supabaseRepo
    storage/         ImageStore (interfaz) + localStore + supabaseStore
    images.ts        sniff del tipo real, HEIC→JPEG, sharp → variantes WebP
  scripts/hash-password.ts
  tests/             vitest (unidad) + playwright (e2e y capturas)
```

- **Selección del adaptador:** `DATA_BACKEND=local|supabase`, con `local` por defecto.
  - `local` guarda `data/cards.json` y `data/uploads/` (git-ignored) y no sirve en Vercel,
    porque ahí el disco es efímero. El README lo advierte.
  - Con `supabase`, la tabla `cards` y el bucket público `cards` se crean con un SQL incluido en
    `supabase/schema.sql`. La service role key solo se usa en el servidor.
- **Modelo `cards`:** `id uuid`, `title text`, `description text`, `price_clp int (>0)`,
  `image_url text`, `created_at`, `updated_at`.
- **Imágenes:** al guardar se generan variantes WebP de 480, 960 y 1600 px de ancho con la
  convención `<id>-<w>.webp`. `image_url` apunta a la de 1600 y el `srcset` se arma con la
  convención. Así no dependemos de la cuota de optimización de imágenes de Vercel.
- **Límite de Vercel:** el cuerpo de una petición a una función tiene un máximo de 4,5 MB. Por
  eso el navegador reduce la foto (canvas, ~2000 px, JPEG ~0,85) antes de subirla. El
  servidor igual valida el tipo real (magic bytes), con un tope de 8 MB, y vuelve a codificar.
  HEIC: se convierte en el servidor con `heic-convert`. Además, iOS normalmente entrega JPEG
  desde el input de archivo.
- **Frescura:** el catálogo se renderiza dinámicamente y las escrituras llaman a `revalidatePath`.
  La carta aparece apenas se publica.

## 6. Autenticación y seguridad

- Variables de entorno: `ADMIN_USER`, `ADMIN_PASSWORD_HASH` (bcrypt, costo 12) y `SESSION_SECRET`
  (32+ bytes). `npm run hash-password` pide la contraseña por stdin sin mostrarla y entrega
  el hash. `.env.example` va sin valores y `.env*` en `.gitignore`.
- `verifyCredentials`: compara el usuario en tiempo constante (`timingSafeEqual` sobre hashes
  SHA-256) y siempre ejecuta `bcrypt.compare`, incluso si el usuario es incorrecto (contra un hash
  señuelo), para no filtrar por tiempo cuál de los dos falló. El mensaje de error siempre
  es "Usuario o contraseña incorrectos".
- Sesión: un JWT HS256 (`jose`) en la cookie `gama_session` con `httpOnly`, `Secure` (en
  producción), `SameSite=Lax`, `Path=/` y 7 días de vigencia. "Cerrar sesión" la borra.
- Rate limit: 5 intentos fallidos por IP en 15 minutos, con respuesta 429 y un mensaje claro.
  En local se guarda en memoria y en Supabase en una tabla `login_attempts`, porque la memoria
  no se comparte entre instancias serverless.
- Cada route handler de escritura y cada página del panel validan la sesión en el servidor.
  Un middleware redirige `/gamaadmin/*` al login, pero no es la única barrera.
- CSRF: `SameSite=Lax` más la verificación del header `Origin` en los POST/PUT/DELETE del panel.
- `/gamaadmin`: `robots: noindex, nofollow` en la metadata, el header `X-Robots-Tag`,
  `Disallow` en `robots.txt` y ningún enlace desde la tienda.

## 7. Tienda pública: comportamiento

- Enlace de cada carta: `https://wa.me/56981273047?text=` + `encodeURIComponent('Hola Gama
  Singles! Me interesa la carta "<título>" a $<precio>. ¿Sigue disponible?')`.
- Botón flotante: el enlace global del prompt, con `aria-label` "Escribir a Gama Singles por
  WhatsApp", un mínimo de 48×48 px, `safe-area-inset-bottom` y una entrada sutil (ninguna con
  reduced-motion). La grilla deja espacio abajo para que el botón no tape nada.
- Búsqueda y orden: en el cliente sobre la lista ya cargada, reflejados en la URL (`?q=&orden=`).
- Estados: skeleton con la forma real de la tarjeta, vacío ("Todavía no hay cartas
  publicadas. Las novedades salen primero en Instagram" + enlace) y error ("No pudimos
  cargar el catálogo" + Reintentar), que nunca se confunden.
- Footer con Instagram (instagram.com/gamasingles) y Facebook (facebook.com/gamasingles).
- Envíos: courier, plazos y costos quedan como `[Completar: …]`, visibles solo como
  placeholders marcados.

## 8. Panel: comportamiento

- Login → lista de cartas (miniatura, título, precio, Editar, Eliminar con confirmación) → botón
  "Nueva carta".
- Formulario: imagen (con vista previa), título (obligatorio), descripción y precio (solo
  dígitos, formateado en vivo). "Publicar carta" se deshabilita mientras envía y al terminar
  muestra una confirmación con un enlace a la carta en la tienda.
- Los placeholders siguen el formato de Instagram: título `🔥 Charizard ex #199 · Scarlet &
  Violet 151` y descripción `🇪🇸 Español · NM · en toploader`.

## 9. Datos de ejemplo

Solo en modo local se precargan las 3 fotos reales que entregó el dueño (Charizard GX 9/68,
Charizard ex #199 y Moltres, Zapdos & Articuno GX 44/68) con precios **de ejemplo**,
marcados en el seed como demo. En producción no se precarga nada.

## 10. Pruebas y verificación

- Vitest (TDD): formatCLP/parsePrice, buildCardLink, verifyCredentials, firma y expiración de
  la sesión, rate limit, CRUD del repositorio local, validación de imagen (tipo real y
  tamaño) y que las rutas de escritura rechacen peticiones sin sesión.
- Playwright: el flujo completo de login → publicar → ver en la tienda → editar → eliminar, y
  capturas a 375, 768, 1280 y 1920 px.
- Supabase real no se puede probar desde aquí, porque no hay cuenta. El adaptador cumple la
  misma interfaz y se prueba con un cliente simulado. Queda en la lista de "no verificado".

## 11. Pendiente del dueño

- El archivo original del logo (por ahora se usa el recorte de la captura).
- Los datos de envío: courier, plazos y costos.
- Crear cuentas en Supabase y Vercel para publicar. El README explica cómo.
- Cambiar la contraseña del panel antes de publicar, porque circuló en texto plano.
