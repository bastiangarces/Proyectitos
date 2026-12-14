# Gama Singles

Tienda web de **Gama | Pokémon TCG Singles Chile** (Instagram [@gamasingles](https://www.instagram.com/gamasingles)).
Es una vitrina: no hay carrito. Cada carta tiene un botón que abre WhatsApp (+56 9 8127 3047) con el mensaje listo.

- **Tienda pública:** `/` (catálogo con búsqueda y orden) y `/carta/<id>` (detalle).
- **Panel privado:** `/gamaadmin`, para publicar, editar y eliminar cartas. No está enlazado desde el sitio y pide usuario y contraseña.

Stack: Next.js 16 (App Router) + TypeScript, desplegado en Vercel, con datos y fotos en Supabase.

---

## 1. Correr en local

Requisitos: Node 20 o superior.

```bash
npm install
cp .env.example .env.local
npm run hash-password        # pide la contraseña del panel y te da el hash
```

Completa `.env.local`:

| Variable | Qué poner |
|---|---|
| `ADMIN_USER` | `gama` |
| `ADMIN_PASSWORD_HASH` | La línea que imprime `npm run hash-password` en "Para .env.local" (con cada `$` escrito como `\$`). |
| `SESSION_SECRET` | 32 o más caracteres al azar: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `DATA_BACKEND` | `local` (guarda cartas y fotos en `./data`, que no se sube a git) |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` |

```bash
npm run seed:demo   # opcional: 3 cartas de ejemplo (fotos de catalogo/fotos, precios de prueba)
npm run dev         # http://localhost:3000
```

> **Ojo con el `$`:** Next.js lee `$ALGO` dentro de `.env.local` como si fuera una variable. Por eso el hash va escapado (`\$2b\$12\$...`). En Vercel, en cambio, se pega tal cual.

### Pruebas

```bash
npm test            # pruebas unitarias (formato CLP, enlace WhatsApp, login, sesión, CRUD, imágenes)
npm run typecheck

# Flujo completo y capturas, con la app corriendo (npm run build && npm start, o npm run dev):
E2E_BASE=http://localhost:3000 E2E_PASSWORD='<tu contraseña>' npm run e2e
E2E_BASE=http://localhost:3000 E2E_PASSWORD='<tu contraseña>' SHOTS_DIR=./screenshots npm run screens
```

El flujo e2e crea una carta de prueba, la edita y la elimina. Necesita Playwright con Chromium instalado.

---

## 2. Entrar al panel

1. Ve a `https://<tu-dominio>/gamaadmin` (en local, `http://localhost:3000/gamaadmin`).
2. Usuario `gama` y la contraseña con la que generaste el hash.
3. "Nueva carta": foto, título, descripción y precio. Al publicar, la carta aparece de inmediato en la tienda.
4. "Cerrar sesión" está arriba a la derecha. La sesión dura 7 días.

Después de 5 intentos fallidos desde la misma IP, el login se bloquea por 15 minutos.

**Para cambiar la contraseña:** corre `npm run hash-password` con la nueva, reemplaza `ADMIN_PASSWORD_HASH` (en `.env.local` y en Vercel) y vuelve a desplegar.

Formato sugerido para los títulos, igual que en Instagram:
`Charizard ex #199 · Scarlet & Violet 151 · 🇪🇸 Español · NM`

---

## 3. Supabase (datos y fotos)

1. Crea un proyecto gratis en [supabase.com](https://supabase.com).
2. **SQL Editor → New query**, pega el contenido de [`supabase/schema.sql`](supabase/schema.sql) y presiona **Run**. Esto crea:
   - la tabla `cards` (id, title, description, price_clp, image_url, created_at, updated_at),
   - la tabla `login_attempts` (para limitar intentos de login entre servidores),
   - el bucket público `cards` para las fotos (máximo 8 MB, solo WebP, que es lo que genera el servidor).
   Las tablas tienen RLS activado y sin políticas: solo el servidor, con la service role key, puede leer y escribir.
3. **Project Settings → API**: copia la *Project URL* y la *service_role key*.

La service role key es secreta: va solo en variables de entorno del servidor, nunca en el código ni con prefijo `NEXT_PUBLIC_`.

---

## 4. Desplegar en Vercel

1. Sube este repositorio a GitHub e impórtalo en [vercel.com/new](https://vercel.com/new). Si el proyecto está dentro de una carpeta del repo, en **Root Directory** elige `gama-singles`.
2. En **Settings → Environment Variables** agrega:

| Variable | Valor |
|---|---|
| `ADMIN_USER` | `gama` |
| `ADMIN_PASSWORD_HASH` | El hash **sin** escapar (la segunda línea que imprime `npm run hash-password`) |
| `SESSION_SECRET` | Un secreto nuevo, distinto al de tu computador |
| `DATA_BACKEND` | `supabase` |
| `SUPABASE_URL` | La Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | La service role key |
| `SUPABASE_BUCKET` | `cards` |
| `NEXT_PUBLIC_SITE_URL` | `https://<tu-dominio>` sin barra final |

3. Despliega. Abre `https://<tu-dominio>/gamaadmin` y publica la primera carta.

`npm run seed:demo` funciona solo en local. En producción la tienda parte vacía y muestra "Todavía no hay cartas publicadas" hasta que subas la primera.

---

## 4b. Publicar en GitHub Pages (solo la tienda)

GitHub Pages solo sirve páginas fijas, sin servidor. Por eso ahí se publica **la tienda sin el panel**: no hay `/gamaadmin`, y las cartas se cargan editando archivos en el repositorio. Cuando tengas Vercel y Supabase, la versión completa (con panel) sigue funcionando igual, sin cambios.

Dirección: `https://<tu-usuario>.github.io/Proyectitos/`

**Activarlo (una sola vez):** en GitHub, ve al repositorio → **Settings → Pages → Build and deployment → Source** y elige **GitHub Actions**. Desde ahí, cada cambio en `main` dentro de `gama-singles/` publica el sitio solo en un par de minutos. El progreso se ve en la pestaña **Actions**.

**Agregar o cambiar cartas** (se puede hacer desde la web de GitHub, también en el teléfono):

1. Sube la foto a `gama-singles/catalogo/fotos/` (**Add file → Upload files**). Sirven JPG, PNG, WebP o HEIC.
2. Edita `gama-singles/catalogo/cartas.json` (el lápiz ✏️) y agrega un bloque **al principio** de la lista. La primera de la lista aparece primero en la tienda:

```json
[
  {
    "foto": "pikachu-vmax.jpg",
    "titulo": "⚡ Pikachu VMAX #44/185 · Vivid Voltage · 🇺🇸 Inglés · NM",
    "descripcion": "🇺🇸 Inglés · NM\nEn toploader.",
    "precio": 25990
  },
  { "foto": "...", "titulo": "...", "precio": 0 }
]
```

- `precio`: en pesos, sin puntos (`25990`) o con puntos entre comillas (`"25.990"`).
- `descripcion` es opcional; `\n` es un salto de línea.
- `"publicar": false` deja la carta guardada pero oculta (sirve para las vendidas o las que aún no tienen precio).
- Separa cada bloque con una coma. Si algo queda mal, la publicación se detiene y en **Actions** aparece qué carta revisar, por ejemplo: `Carta 2: falta el título.` El sitio anterior sigue en línea mientras tanto.

Para probarlo en tu computador: `npm run build:pages` deja el sitio en `out-pages/`.

## 5. Seguridad del panel

- Las credenciales no están en el código: el usuario y el hash bcrypt (costo 12) viven en variables de entorno. `.env*` está en `.gitignore`, salvo `.env.example`, que no lleva valores reales.
- La contraseña se verifica solo en el servidor. El usuario se compara en tiempo constante y bcrypt corre siempre, aunque el usuario sea incorrecto. El mensaje de error es siempre "Usuario o contraseña incorrectos".
- La sesión es una cookie `httpOnly`, `Secure` (en producción), `SameSite=Lax`, firmada (JWT HS256 con `SESSION_SECRET`) y con expiración de 7 días.
- Todas las rutas de escritura (`/api/admin/*`) validan la sesión en el servidor y rechazan peticiones de otro origen. Las páginas del panel también la validan antes de mostrarse.
- Límite de intentos de login por IP: 5 intentos cada 15 minutos. Cada intento se anota antes de revisar la contraseña, así que mandar muchos en paralelo no sirve para saltarse el límite. La IP se toma de `x-forwarded-for`, que en Vercel pone la propia plataforma; si despliegas en otro lado, asegúrate de que tu proxy también la reescriba.
- "Cerrar sesión" borra la cookie de ese navegador. Si crees que alguien copió tu sesión, cambia `SESSION_SECRET` en Vercel y vuelve a desplegar: eso cierra todas las sesiones abiertas.
- Subida de fotos: el servidor revisa el tipo real del archivo por sus primeros bytes (JPG, PNG, WebP o HEIC), rechaza más de 8 MB o más de 80 megapíxeles, corrige la orientación, quita los metadatos (EXIF/GPS) y genera versiones WebP de 480, 960 y 1600 px.
- `/gamaadmin` y `/api/` están bloqueados en `robots.txt`, con `noindex, nofollow` en los metadatos y en la cabecera `X-Robots-Tag`.

---

## 6. Qué falta completar

- **Envíos:** la sección "Envíos a todo Chile" tiene campos marcados "Por completar" (empresa de envío, plazo y costo). Edita la función `Shipping` en `components/store/Sections.tsx` y reemplaza cada `<Pendiente>` por el dato real.
- **Logo:** `public/brand/gama-wordmark.png` se recortó de una captura de Instagram. Si tienes el archivo original (SVG o PNG grande), reemplázalo con el mismo nombre.
- **Precios de las cartas demo:** son de ejemplo y solo existen en local.
