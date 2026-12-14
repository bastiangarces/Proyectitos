import { randomUUID } from 'node:crypto'
import { verifyCredentials } from '../auth/credentials'
import { createSessionToken } from '../auth/session'
import { clientIp, hasSession, isSameOrigin, serializeSessionCookie } from '../auth/request'
import type { RateLimiter } from '../auth/rate-limit'
import type { CardRepository } from '../cards/types'
import type { ImageStore } from '../storage/types'
import { validateCardInput, type CardErrors } from '../cards/validate'
import { VARIANT_WIDTHS, variantUrl } from '../cards/variants'
import { ImageError, MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL, processUpload } from '../images'

export type AdminDeps = {
  auth: { user: string; hash: string; secret: string }
  repo: CardRepository
  images: ImageStore
  limiter: RateLimiter
  revalidate: (path: string) => void
}

export const LOGIN_ERROR = 'Usuario o contraseña incorrectos'
/** Un login real pesa menos de 1 KB; no se lee nada más grande. */
const LOGIN_MAX_BODY = 4096

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  })

const forbidden = () => json({ error: 'Origen no permitido.' }, 403)
const unauthorized = () => json({ error: 'Tu sesión expiró. Vuelve a iniciar sesión.' }, 401)

async function guard(req: Request, deps: AdminDeps): Promise<Response | null> {
  if (!(await hasSession(req, deps.auth.secret))) return unauthorized()
  if (!isSameOrigin(req)) return forbidden()
  return null
}

// ---------- Login / logout ----------

export async function handleLogin(req: Request, deps: AdminDeps): Promise<Response> {
  if (!isSameOrigin(req)) return forbidden()
  const tooBig = () => json({ error: 'Solicitud demasiado grande.' }, 413)
  if (Number(req.headers.get('content-length') ?? 0) > LOGIN_MAX_BODY) return tooBig()
  const raw = await req.text().catch(() => '')
  if (raw.length > LOGIN_MAX_BODY) return tooBig()
  const ip = clientIp(req)
  const gate = await deps.limiter.attempt(ip)
  if (!gate.allowed) {
    const mins = Math.ceil(gate.retryAfterSec / 60)
    return json(
      { error: `Demasiados intentos. Espera ${mins} ${mins === 1 ? 'minuto' : 'minutos'} y vuelve a intentarlo.` },
      429,
      { 'retry-after': String(gate.retryAfterSec) },
    )
  }

  let user = ''
  let password = ''
  try {
    const body = JSON.parse(raw) as { user?: unknown; password?: unknown }
    user = typeof body.user === 'string' ? body.user.trim() : ''
    password = typeof body.password === 'string' ? body.password : ''
  } catch {
    return json({ error: LOGIN_ERROR }, 400)
  }

  const ok = await verifyCredentials(user, password, { user: deps.auth.user, hash: deps.auth.hash })
  if (!ok) return json({ error: LOGIN_ERROR }, 401)
  await deps.limiter.reset(ip)
  const token = await createSessionToken(deps.auth.secret)
  return json({ ok: true }, 200, { 'set-cookie': serializeSessionCookie(token) })
}

export async function handleLogout(req: Request): Promise<Response> {
  if (!isSameOrigin(req)) return forbidden()
  return json({ ok: true }, 200, { 'set-cookie': serializeSessionCookie('', 0) })
}

// ---------- Cartas ----------

type Parsed =
  | { ok: true; input: { title: string; description: string; price_clp: number }; image: Buffer | null }
  | { ok: false; res: Response }

async function parseCardForm(req: Request, requireImage: boolean): Promise<Parsed> {
  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return { ok: false, res: json({ error: 'No pudimos leer el formulario.' }, 400) }
  }
  const v = validateCardInput({ title: form.get('title'), description: form.get('description'), price: form.get('price') })
  const errors: CardErrors = v.ok ? {} : { ...v.errors }

  const file = form.get('image')
  let image: Buffer | null = null
  if (file && typeof file !== 'string' && file.size > 0) {
    if (file.size > MAX_UPLOAD_BYTES) errors.image = `La imagen pesa más de ${MAX_UPLOAD_LABEL}.`
    else image = Buffer.from(await file.arrayBuffer())
  } else if (requireImage) {
    errors.image = 'Sube una foto de la carta.'
  }

  if (!v.ok || Object.keys(errors).length) {
    return { ok: false, res: json({ error: 'Revisa los campos marcados.', errors }, 400) }
  }
  return { ok: true, input: v.value, image }
}

/** Procesa y sube las variantes. Devuelve la URL de 1600 px o un error por campo. */
async function storeImage(
  deps: AdminDeps,
  cardId: string,
  image: Buffer,
): Promise<{ ok: true; url: string } | { ok: false; res: Response }> {
  let variants
  try {
    variants = (await processUpload(image)).variants
  } catch (e) {
    const msg = e instanceof ImageError ? e.message : 'No pudimos procesar la imagen.'
    return { ok: false, res: json({ error: 'Revisa los campos marcados.', errors: { image: msg } }, 400) }
  }
  const version = Date.now().toString(36)
  let url = ''
  for (const v of variants) {
    const u = await deps.images.put(`${cardId}/${version}-${v.width}.webp`, v.data, 'image/webp')
    if (v.width === 1600) url = u
  }
  return { ok: true, url }
}

function variantKeys(deps: AdminDeps, imageUrl: string): string[] {
  return VARIANT_WIDTHS.map((w) => deps.images.keyFromUrl(variantUrl(imageUrl, w))).filter((k): k is string => !!k)
}

function revalidateCard(deps: AdminDeps, id: string) {
  deps.revalidate('/')
  deps.revalidate(`/carta/${id}`)
  deps.revalidate('/gamaadmin')
}

export async function handleCreate(req: Request, deps: AdminDeps): Promise<Response> {
  const denied = await guard(req, deps)
  if (denied) return denied
  const parsed = await parseCardForm(req, true)
  if (!parsed.ok) return parsed.res

  const id = randomUUID()
  const stored = await storeImage(deps, id, parsed.image!)
  if (!stored.ok) return stored.res
  try {
    const card = await deps.repo.create({ ...parsed.input, id, image_url: stored.url })
    revalidateCard(deps, id)
    return json({ card }, 201)
  } catch (e) {
    await deps.images.removePrefix(`${id}/`).catch(() => undefined)
    throw e
  }
}

export async function handleUpdate(req: Request, id: string, deps: AdminDeps): Promise<Response> {
  const denied = await guard(req, deps)
  if (denied) return denied
  const existing = await deps.repo.get(id)
  if (!existing) return json({ error: 'Esa carta ya no existe.' }, 404)
  const parsed = await parseCardForm(req, false)
  if (!parsed.ok) return parsed.res

  let image_url: string | undefined
  if (parsed.image) {
    const stored = await storeImage(deps, id, parsed.image)
    if (!stored.ok) return stored.res
    image_url = stored.url
  }
  const card = await deps.repo.update(id, { ...parsed.input, image_url })
  if (!card) return json({ error: 'Esa carta ya no existe.' }, 404)
  if (image_url && existing.image_url !== image_url) {
    await deps.images.remove(variantKeys(deps, existing.image_url)).catch(() => undefined)
  }
  revalidateCard(deps, id)
  return json({ card })
}

export async function handleDelete(req: Request, id: string, deps: AdminDeps): Promise<Response> {
  const denied = await guard(req, deps)
  if (denied) return denied
  const removed = await deps.repo.remove(id)
  if (!removed) return json({ error: 'Esa carta ya no existe.' }, 404)
  await deps.images.removePrefix(`${id}/`).catch(() => undefined)
  revalidateCard(deps, id)
  return json({ ok: true })
}
