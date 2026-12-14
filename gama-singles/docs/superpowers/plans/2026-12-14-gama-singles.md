# Gama Singles: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir la vitrina pública de cartas con cierre por WhatsApp y el panel `/gamaadmin` para publicar, editar y eliminar cartas.

**Architecture:** Next.js App Router en `gama-singles/`. La lógica pura (formato, enlaces, autenticación, imágenes y repositorio) vive en `lib/`, tiene pruebas Vitest y no depende de Next. Los route handlers y las páginas son una capa delgada sobre `lib/`. Los datos pasan por las interfaces `CardRepository` e `ImageStore`, con adaptador `local` (archivos) o `supabase`.

**Tech Stack:** Next 16.5, React 19.3, TypeScript 5.9, CSS propio (custom properties y CSS Modules, sin framework de UI), sharp, heic-convert, bcryptjs, jose, @supabase/supabase-js, Vitest y Playwright 1.63 (el instalado en el entorno).

**Spec:** `gama-singles/docs/superpowers/specs/2026-12-14-gama-singles-design.md`

## Global Constraints

- Todo el texto de la interfaz va en español de Chile. Los precios se muestran como `$12.990` (punto de miles, sin decimales).
- Número de WhatsApp `56981273047`. Mensaje de cada carta: `Hola Gama Singles! Me interesa la carta "<título>" a $<precio>. ¿Sigue disponible?`
- Enlace global: `https://wa.me/56981273047?text=Hola%20Gama%20Singles!%20Quiero%20consultar%20por%20cartas`
- Mensaje de login fallido: `Usuario o contraseña incorrectos`.
- Rate limit: 5 fallos por IP en 15 min, respuesta 429.
- Cookie `gama_session`: httpOnly, SameSite=Lax, Secure en producción y 7 días de vigencia.
- Imagen: JPG, PNG, WebP o HEIC, con un máximo de 8 MB. Variantes WebP de 480, 960 y 1600 px de ancho. Las tarjetas son 4:5 con `object-fit: cover`.
- Ninguna credencial real en archivos versionados. Solo en `.env.local`, que va en `.gitignore`.
- Marca: violeta `#8F52E8`, rosado `#F062AE`, naranjo `#FD8054`, azul marino `#1B1F3C`, crema `#F4F3EE`, barrita `#6C4EFC` y tipografía Poppins.

## Review Focus

1. Un título con comillas, `&`, `#` o emoji en el enlace de WhatsApp tiene que codificarse completo, sin cortar el mensaje (Task 1).
2. Si se pega un precio como `$12.990`, `12,990` o con espacios, debe quedar `12990`. `0`, negativos o vacíos se rechazan (Task 1).
3. Un archivo que no es imagen pero tiene extensión `.jpg` se rechaza por su contenido, no por el nombre (Task 4).
4. Una cookie alterada o vencida cuenta como sin sesión: la API responde 401 y el panel redirige al login (Task 2 y Task 5).
5. Si se busca "pokemon", tiene que encontrar "Pokémon": la búsqueda ignora tildes y mayúsculas (Task 1).

---

### Task 1: Base del proyecto + formato CLP + WhatsApp + búsqueda

**Files:**
- Create: `gama-singles/package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `.gitignore`, `.env.example`
- Create: `lib/format.ts`, `lib/whatsapp.ts`, `lib/search.ts`
- Test: `tests/unit/format.test.ts`, `tests/unit/whatsapp.test.ts`, `tests/unit/search.test.ts`

**Interfaces:**
- Produces: `formatCLP(n: number): string`, `parsePrice(input: string): number | null`, `buildCardLink(title: string, priceClp: number): string`, `GLOBAL_WHATSAPP_URL: string`, `filterAndSort<T extends {title:string;price_clp:number;created_at:string}>(items: T[], q: string, orden: 'nuevas'|'menor'|'mayor'): T[]`

- [ ] Prueba: `formatCLP(12990) === '$12.990'`, `formatCLP(1500000) === '$1.500.000'` y `formatCLP(990) === '$990'`.
- [ ] Prueba: `parsePrice('$12.990') === 12990`, `parsePrice('12,990') === 12990`, `parsePrice(' 5 000 ') === 5000`, y `parsePrice('0')`, `parsePrice('')` y `parsePrice('abc')` son `null`. Por encima de `99999999` también es `null`.
- [ ] Prueba: `buildCardLink('Charizard ex #199 · "SV 151" & más 🔥', 12990)` empieza con `https://wa.me/56981273047?text=` y `decodeURIComponent` del resto es igual al mensaje exacto con `$12.990`.
- [ ] Prueba: `filterAndSort` con `q='pokemon'` encuentra `Pokémon`. `'menor'` ordena por precio ascendente, `'mayor'` descendente y `'nuevas'` por created_at descendente.
- [ ] Correr `npx vitest run` y ver que falla. Implementar. `formatCLP` usa `Intl.NumberFormat('es-CL')` y normaliza el separador a `.`. La búsqueda usa `normalize('NFD')` y quita los diacríticos.
- [ ] Correr `npx vitest run`: PASS. Commit.

### Task 2: Autenticación (credenciales, sesión y rate limit) + script de hash

**Files:**
- Create: `lib/auth/credentials.ts`, `lib/auth/session.ts`, `lib/auth/rate-limit.ts`, `lib/env.ts`, `scripts/hash-password.mjs`
- Test: `tests/unit/auth.test.ts`

**Interfaces:**
- Produces: `verifyCredentials(user: string, password: string, cfg: {user: string; hash: string}): Promise<boolean>`, `createSessionToken(secret: string, now?: number): Promise<string>`, `verifySessionToken(token: string | undefined, secret: string): Promise<boolean>`, `SESSION_COOKIE = 'gama_session'`, `SESSION_MAX_AGE = 604800`, `interface RateLimiter { check(ip: string): Promise<{allowed: boolean; retryAfterSec: number}>; fail(ip: string): Promise<void>; reset(ip: string): Promise<void> }`, `createMemoryRateLimiter(opts?: {max?: number; windowMs?: number; now?: () => number}): RateLimiter`, `getEnv(): {adminUser; adminHash; sessionSecret; backend: 'local'|'supabase'; ...}`

- [ ] Pruebas: el usuario y la contraseña correctos devuelven true. La contraseña mala devuelve false. Un usuario malo con la contraseña correcta devuelve false, y aun así llama a bcrypt (se verifica que tarda más de 0 ms con un hash de costo 4). Un token recién creado es válido. Un token con un carácter cambiado es inválido. Un token creado 8 días antes es inválido. `undefined` es inválido. En el rate limiter, después de 5 `fail` se obtiene `allowed=false` con `retryAfterSec>0`, y al avanzar `now` 15 minutos vuelve a `allowed`.
- [ ] Implementar con `bcryptjs.compare`, `crypto.timingSafeEqual` sobre SHA-256 del usuario y `jose` `SignJWT`/`jwtVerify` (HS256, `exp`).
- [ ] `scripts/hash-password.mjs` lee la contraseña de stdin sin eco, o de `argv[2]` si se pasa, e imprime `bcrypt.hash(pw, 12)`. En `package.json`: `"hash-password": "node scripts/hash-password.mjs"`.
- [ ] Vitest PASS. Commit.

### Task 3: Repositorio de cartas e ImageStore (local + supabase)

**Files:**
- Create: `lib/cards/types.ts`, `lib/cards/validate.ts`, `lib/cards/local-repo.ts`, `lib/cards/supabase-repo.ts`, `lib/cards/index.ts`, `lib/storage/local-store.ts`, `lib/storage/supabase-store.ts`, `lib/storage/index.ts`, `supabase/schema.sql`
- Test: `tests/unit/cards.test.ts`

**Interfaces:**
- Produces: `type Card = {id: string; title: string; description: string; price_clp: number; image_url: string; created_at: string; updated_at: string}`, `type CardInput = {title: string; description: string; price_clp: number}`, `validateCardInput(raw: {title?: unknown; description?: unknown; price?: unknown}): {ok: true; value: CardInput} | {ok: false; errors: Partial<Record<'title'|'description'|'price', string>>}`, `interface CardRepository { list(): Promise<Card[]>; get(id: string): Promise<Card|null>; create(c: CardInput & {id: string; image_url: string}): Promise<Card>; update(id: string, patch: Partial<CardInput> & {image_url?: string}): Promise<Card|null>; remove(id: string): Promise<boolean> }`, `interface ImageStore { put(key: string, data: Buffer, contentType: string): Promise<string /*url*/>; removePrefix(prefix: string): Promise<void> }`, `getCardRepository(): CardRepository`, `getImageStore(): ImageStore`, `variantUrl(imageUrl: string, w: 480|960|1600): string`
- Límites de validación: título de 1 a 120 caracteres tras trim, descripción de hasta 1000 y precio con `parsePrice`.

- [ ] Pruebas con `LocalCardRepository(tmpDir)`: create, list (orden por created_at desc), get, update (cambia updated_at), remove (devuelve true y después get es null). Remove de un id inexistente devuelve false. `validateCardInput` rechaza un título vacío y un precio `'0'`, y acepta `'$12.990'`. El repositorio de Supabase se prueba con un cliente simulado que mapea `from('cards').select/insert/update/delete`.
- [ ] Implementar. El repositorio local escribe de forma atómica (tmp + rename) en `data/cards.json`. El store local escribe en `data/uploads/<key>` y devuelve `/api/img/<key>`. El de Supabase usa el bucket `cards` y `getPublicUrl`.
- [ ] Vitest PASS. Commit.

### Task 4: Procesamiento de imágenes

**Files:**
- Create: `lib/images.ts`
- Test: `tests/unit/images.test.ts`

**Interfaces:**
- Produces: `MAX_UPLOAD_BYTES = 8*1024*1024`, `sniffImageType(buf: Buffer): 'jpeg'|'png'|'webp'|'heic'|null`, `processUpload(buf: Buffer): Promise<{variants: {width: 480|960|1600; data: Buffer}[]}>`, que lanza `ImageError` con un `message` en español.

- [ ] Pruebas: un PNG generado con sharp se detecta como 'png'. Un texto con nombre `.jpg` devuelve null y `processUpload` lanza "El archivo no es una imagen válida". Un buffer de más de 8 MB lanza "La imagen pesa más de 8 MB". Un JPEG de 3000×4000 produce 3 variantes WebP de anchos 480, 960 y 1600 (con `withoutEnlargement`: un original de 800 px da variantes de ≤800).
- [ ] Implementar la detección por magic bytes (FFD8FF, 89504E47, RIFF....WEBP, ftyp heic/heix/mif1). HEIC pasa por `heic-convert` a JPEG y después por sharp con `.rotate()` (EXIF) y `.webp({quality: 82})`.
- [ ] Vitest PASS. Commit.

### Task 5: API del panel (login, logout y CRUD) con sesión y Origin

**Files:**
- Create: `lib/auth/guard.ts`, `app/api/admin/login/route.ts`, `app/api/admin/logout/route.ts`, `app/api/admin/cards/route.ts`, `app/api/admin/cards/[id]/route.ts`, `app/api/img/[...key]/route.ts`, `lib/cards/service.ts`
- Test: `tests/unit/api.test.ts`

**Interfaces:**
- Consumes: Tasks 2, 3 y 4.
- Produces: `requireSession(req: Request): Promise<Response | null>` (null = ok, o 401), `sameOrigin(req: Request): boolean`, `createCard(form: FormData, deps): Promise<{ok:true; card: Card} | {ok:false; status: number; errors}>`, `updateCard(id, form, deps)`, `deleteCard(id, deps)`.
- Endpoints: `POST /api/admin/login` (JSON `{user,password}`) → 200 con Set-Cookie, 401 con el mensaje genérico o 429. `POST /api/admin/logout` → 200 y borra la cookie. `POST /api/admin/cards` (multipart image,title,description,price) → 201. `PUT|DELETE /api/admin/cards/:id` → 200, 404 o 401. Las escrituras llaman a `revalidatePath('/')` y `revalidatePath('/carta/'+id)`.

- [ ] Pruebas, llamando a los handlers con `new Request(...)` y con env y repositorio en un directorio temporal: el login correcto devuelve 200 con cookie httpOnly; el incorrecto, 401 con el mensaje exacto; el sexto intento, 429. POST, PUT y DELETE sin cookie devuelven 401; con una cookie alterada, 401; con un Origin distinto, 403. POST con sesión y una imagen PNG crea la carta y `list()` la contiene. DELETE la elimina y borra las imágenes. PUT sin imagen conserva `image_url`.
- [ ] Implementar. `revalidatePath` se envuelve en try/catch, porque fuera de Next no existe el contexto. La IP sale de `x-forwarded-for` (primer valor) o es `'local'`.
- [ ] Vitest PASS. Commit.

### Task 6: PRODUCT.md y DESIGN.md (impeccable init + shape)

**Files:** Create `gama-singles/PRODUCT.md` y `gama-singles/DESIGN.md`

- [ ] `/impeccable init`: PRODUCT.md con el producto, el público, la marca y los dos modos (Persuade para la tienda, Operate para el panel).
- [ ] `/impeccable shape`: elegir el mundo visual y documentarlo en DESIGN.md (tokens, tipografía, grilla, foil o tilt, movimiento y estados), con apoyo de `frontend-design`. Commit.

### Task 7: Tienda pública

**Files:**
- Create: `app/layout.tsx`, `app/globals.css`, `app/(tienda)/layout.tsx`, `app/(tienda)/page.tsx`, `app/(tienda)/loading.tsx`, `app/(tienda)/error.tsx`, `app/(tienda)/carta/[id]/page.tsx`, `app/(tienda)/carta/[id]/not-found.tsx`, `components/store/*`, `app/robots.ts`, `app/sitemap.ts`, `public/brand/*`
- [ ] El catálogo (server) entrega las cartas a `<Catalog>` (client) con búsqueda y orden sincronizados con `?q=&orden=`. Cada tarjeta lleva `<picture>`/`img srcset` 4:5, título, descripción corta, precio y botón de WhatsApp.
- [ ] El detalle muestra la imagen grande, el texto completo, el CTA principal de WhatsApp (con degradado) y "Volver al catálogo".
- [ ] Secciones "Cómo comprar" (3 pasos) y "Envíos a todo Chile" (con placeholders `[Completar: …]`), y footer con Instagram y Facebook.
- [ ] `<WhatsAppFab>` va solo en `(tienda)/layout`, con aria-label, ≥48 px, safe-area y reduced-motion.
- [ ] Los estados de carga, vacío y error son distintos. `error.tsx` tiene el botón "Reintentar" (`reset()`).
- [ ] `robots.ts`: `Disallow: /gamaadmin`, `/api/`. Commit.

### Task 8: Panel de administración

**Files:**
- Create: `app/gamaadmin/layout.tsx` (metadata noindex), `app/gamaadmin/login/page.tsx`, `app/gamaadmin/page.tsx` (lista), `app/gamaadmin/nueva/page.tsx`, `app/gamaadmin/[id]/editar/page.tsx`, `components/admin/*`, `proxy.ts` (redirige `/gamaadmin/*` sin cookie a `/gamaadmin/login` y agrega `X-Robots-Tag`)
- [ ] Las páginas del panel verifican la sesión en el servidor con `verifySessionToken` y redirigen si no hay sesión.
- [ ] `<CardForm>`: input de archivo `accept="image/*,.heic,.heif"`, vista previa, redimensión en el cliente con canvas (máximo 2000 px, JPEG 0.85, salvo HEIC, que el navegador no puede decodificar: va tal cual), precio formateado en vivo, errores por campo, botón deshabilitado mientras envía y una confirmación con enlace a la carta.
- [ ] La lista tiene miniatura, título, precio, Editar y Eliminar (`<dialog>` de confirmación). "Cerrar sesión" va en el header. Commit.

### Task 9: Datos demo, README y e2e

**Files:** Create `scripts/seed-demo.mjs`, `README.md`, `tests/e2e/flow.mjs`, `tests/e2e/screens.mjs`
- [ ] `npm run seed:demo` procesa las 3 fotos de `seed/` y crea las cartas en el repositorio local. Las fotos son reales; los precios son de ejemplo y quedan marcados en el código.
- [ ] Flujo e2e con Playwright contra `next start`: login malo → mensaje, login bueno → publicar → aparece en `/` → el botón WhatsApp tiene el href correcto → editar el precio → eliminar.
- [ ] Capturas a 375, 768, 1280 y 1920 de `/`, `/carta/[id]`, el login y el formulario.
- [ ] README: correr en local, variables de entorno, `npm run hash-password`, Supabase (schema.sql + bucket), Vercel y cómo entrar a `/gamaadmin`. Commit.

### Task 10: Revisiones

- [ ] `/unslop-anything review` + `treat`, `/impeccable audit`, `adapt`, `harden` y `polish`, `design:accessibility-review` y una revisión de seguridad del login y la subida. Corregir o anotar lo encontrado.
- [ ] `superpowers:verification-before-completion`: vitest, build, e2e y capturas finales. Commit y push.
