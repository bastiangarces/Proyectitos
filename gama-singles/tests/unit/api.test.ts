import { describe, it, expect, beforeEach } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import bcrypt from 'bcryptjs'
import sharp from 'sharp'
import { LocalCardRepository } from '@/lib/cards/local-repo'
import { LocalImageStore } from '@/lib/storage/local-store'
import { createMemoryRateLimiter } from '@/lib/auth/rate-limit'
import { createSessionToken } from '@/lib/auth/session'
import {
  handleLogin,
  handleLogout,
  handleCreate,
  handleUpdate,
  handleDelete,
  type AdminDeps,
} from '@/lib/admin/handlers'

const ORIGIN = 'http://tienda.test'
const SECRET = 's'.repeat(48)
const PASSWORD = 'clave-de-prueba-123'

let deps: AdminDeps
let images: LocalImageStore
let revalidated: string[]

beforeEach(() => {
  const dir = mkdtempSync(path.join(tmpdir(), 'gama-api-'))
  images = new LocalImageStore(path.join(dir, 'uploads'))
  revalidated = []
  deps = {
    auth: { user: 'gama', hash: bcrypt.hashSync(PASSWORD, 4), secret: SECRET },
    repo: new LocalCardRepository(dir),
    images,
    limiter: createMemoryRateLimiter(),
    revalidate: (p) => revalidated.push(p),
  }
})

function jsonReq(url: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(ORIGIN + url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: ORIGIN, host: 'tienda.test', ...headers },
    body: JSON.stringify(body),
  })
}

async function cookie() {
  return `gama_session=${await createSessionToken(SECRET)}`
}

async function png() {
  return sharp({ create: { width: 1200, height: 1500, channels: 3, background: '#F062AE' } }).png().toBuffer()
}

async function formReq(url: string, method: string, fields: Record<string, string>, opts: { image?: Buffer; cookie?: string; origin?: string } = {}) {
  const fd = new FormData()
  for (const [k, v] of Object.entries(fields)) fd.set(k, v)
  if (opts.image) fd.set('image', new Blob([new Uint8Array(opts.image)], { type: 'image/png' }), 'foto.png')
  const headers: Record<string, string> = { origin: opts.origin ?? ORIGIN, host: 'tienda.test' }
  if (opts.cookie) headers.cookie = opts.cookie
  return new Request(ORIGIN + url, { method, headers, body: fd })
}

describe('login', () => {
  it('con credenciales correctas responde 200 y deja una cookie httpOnly', async () => {
    const res = await handleLogin(jsonReq('/api/admin/login', { user: 'gama', password: PASSWORD }), deps)
    expect(res.status).toBe(200)
    const setCookie = res.headers.get('set-cookie')!
    expect(setCookie).toMatch(/^gama_session=/)
    expect(setCookie).toMatch(/HttpOnly/i)
    expect(setCookie).toMatch(/SameSite=Lax/i)
    expect(setCookie).toMatch(/Max-Age=604800/)
  })
  it('con credenciales incorrectas responde 401 con mensaje genérico', async () => {
    const res = await handleLogin(jsonReq('/api/admin/login', { user: 'gama', password: 'mala' }), deps)
    expect(res.status).toBe(401)
    expect((await res.json()).error).toBe('Usuario o contraseña incorrectos')
    expect(res.headers.get('set-cookie')).toBeNull()
  })
  it('al sexto intento fallido desde la misma IP responde 429', async () => {
    const h = { 'x-forwarded-for': '200.1.1.1, 10.0.0.1' }
    for (let i = 0; i < 5; i++) {
      expect((await handleLogin(jsonReq('/api/admin/login', { user: 'x', password: 'y' }, h), deps)).status).toBe(401)
    }
    const blocked = await handleLogin(jsonReq('/api/admin/login', { user: 'gama', password: PASSWORD }, h), deps)
    expect(blocked.status).toBe(429)
    expect(blocked.headers.get('retry-after')).toMatch(/^\d+$/)
    const other = await handleLogin(jsonReq('/api/admin/login', { user: 'gama', password: PASSWORD }, { 'x-forwarded-for': '200.2.2.2' }), deps)
    expect(other.status).toBe(200)
  })
  it('10 intentos en paralelo desde la misma IP: como máximo 5 llegan a verificar la contraseña', async () => {
    const h = { 'x-forwarded-for': '200.3.3.3' }
    const all = await Promise.all(
      Array.from({ length: 10 }, () => handleLogin(jsonReq('/api/admin/login', { user: 'x', password: 'y' }, h), deps)),
    )
    const statuses = all.map((r) => r.status)
    expect(statuses.filter((s) => s === 401)).toHaveLength(5)
    expect(statuses.filter((s) => s === 429)).toHaveLength(5)
  })
  it('un login correcto limpia los intentos fallidos previos', async () => {
    const h = { 'x-forwarded-for': '200.4.4.4' }
    for (let i = 0; i < 4; i++) await handleLogin(jsonReq('/api/admin/login', { user: 'x', password: 'y' }, h), deps)
    expect((await handleLogin(jsonReq('/api/admin/login', { user: 'gama', password: PASSWORD }, h), deps)).status).toBe(200)
    for (let i = 0; i < 5; i++) {
      expect((await handleLogin(jsonReq('/api/admin/login', { user: 'x', password: 'y' }, h), deps)).status).toBe(401)
    }
  })
  it('rechaza un cuerpo de login enorme sin procesarlo', async () => {
    const res = await handleLogin(jsonReq('/api/admin/login', { user: 'gama', password: 'x'.repeat(20000) }), deps)
    expect(res.status).toBe(413)
  })
  it('rechaza un login desde otro origen', async () => {
    const res = await handleLogin(jsonReq('/api/admin/login', { user: 'gama', password: PASSWORD }, { origin: 'http://malo.test' }), deps)
    expect(res.status).toBe(403)
  })
  it('logout borra la cookie', async () => {
    const res = await handleLogout(jsonReq('/api/admin/logout', {}))
    expect(res.headers.get('set-cookie')).toMatch(/gama_session=;.*Max-Age=0/i)
  })
})

describe('escrituras protegidas', () => {
  it('sin sesión: POST, PUT y DELETE responden 401', async () => {
    const fields = { title: 'X', price: '1000' }
    expect((await handleCreate(await formReq('/api/admin/cards', 'POST', fields, { image: await png() }), deps)).status).toBe(401)
    expect((await handleUpdate(await formReq('/api/admin/cards/a', 'PUT', fields), 'a', deps)).status).toBe(401)
    expect((await handleDelete(await formReq('/api/admin/cards/a', 'DELETE', {}), 'a', deps)).status).toBe(401)
  })
  it('con una cookie alterada responde 401', async () => {
    const bad = (await cookie()).slice(0, -3) + 'abc'
    const res = await handleCreate(await formReq('/api/admin/cards', 'POST', { title: 'X', price: '1000' }, { image: await png(), cookie: bad }), deps)
    expect(res.status).toBe(401)
  })
  it('con sesión pero desde otro origen responde 403', async () => {
    const res = await handleCreate(
      await formReq('/api/admin/cards', 'POST', { title: 'X', price: '1000' }, { image: await png(), cookie: await cookie(), origin: 'http://malo.test' }),
      deps,
    )
    expect(res.status).toBe(403)
  })
})

describe('CRUD con sesión', () => {
  it('crea una carta con imagen y aparece en el catálogo', async () => {
    const res = await handleCreate(
      await formReq('/api/admin/cards', 'POST', { title: 'Charizard GX 9/68 · Hidden Fates', description: '🇪🇸 Español · NM', price: '$35.000' }, { image: await png(), cookie: await cookie() }),
      deps,
    )
    expect(res.status).toBe(201)
    const { card } = await res.json()
    expect(card.price_clp).toBe(35000)
    expect(card.image_url).toMatch(new RegExp(`^/api/img/${card.id}/[a-z0-9]+-1600\\.webp$`))
    expect((await deps.repo.list()).map((c) => c.id)).toEqual([card.id])
    expect(await images.read(images.keyFromUrl(card.image_url.replace('-1600', '-480'))!)).not.toBeNull()
    expect(revalidated).toContain('/')
  })
  it('sin imagen o con campos inválidos responde 400 con errores por campo', async () => {
    const res = await handleCreate(await formReq('/api/admin/cards', 'POST', { title: '', price: 'abc' }, { cookie: await cookie() }), deps)
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.errors.title).toBeTruthy()
    expect(body.errors.price).toBeTruthy()
    expect(body.errors.image).toBe('Sube una foto de la carta.')
  })
  it('una imagen falsa responde 400 y no crea nada', async () => {
    const fd = new FormData()
    fd.set('title', 'X')
    fd.set('price', '1000')
    fd.set('image', new Blob(['no soy imagen'], { type: 'image/jpeg' }), 'foto.jpg')
    const req = new Request(ORIGIN + '/api/admin/cards', { method: 'POST', headers: { origin: ORIGIN, host: 'tienda.test', cookie: await cookie() }, body: fd })
    const res = await handleCreate(req, deps)
    expect(res.status).toBe(400)
    expect((await res.json()).errors.image).toMatch(/no es una imagen válida/)
    expect(await deps.repo.list()).toEqual([])
  })
  it('editar sin imagen conserva la foto; con imagen nueva la reemplaza y borra la anterior', async () => {
    const c = await (await handleCreate(await formReq('/api/admin/cards', 'POST', { title: 'A', price: '1000' }, { image: await png(), cookie: await cookie() }), deps)).json()
    const id = c.card.id
    const r1 = await handleUpdate(await formReq(`/api/admin/cards/${id}`, 'PUT', { title: 'A2', description: 'NM', price: '2.000' }, { cookie: await cookie() }), id, deps)
    expect(r1.status).toBe(200)
    const u1 = (await r1.json()).card
    expect(u1.image_url).toBe(c.card.image_url)
    expect(u1.price_clp).toBe(2000)
    await new Promise((r) => setTimeout(r, 5))
    const r2 = await handleUpdate(await formReq(`/api/admin/cards/${id}`, 'PUT', { title: 'A3', price: '3000' }, { image: await png(), cookie: await cookie() }), id, deps)
    const u2 = (await r2.json()).card
    expect(u2.image_url).not.toBe(c.card.image_url)
    expect(await images.read(images.keyFromUrl(c.card.image_url)!)).toBeNull()
    expect(revalidated).toContain(`/carta/${id}`)
  })
  it('editar o eliminar una carta inexistente responde 404', async () => {
    expect((await handleUpdate(await formReq('/api/admin/cards/nope', 'PUT', { title: 'A', price: '1' }, { cookie: await cookie() }), 'nope', deps)).status).toBe(404)
    expect((await handleDelete(await formReq('/api/admin/cards/nope', 'DELETE', {}, { cookie: await cookie() }), 'nope', deps)).status).toBe(404)
  })
  it('eliminar borra la carta y sus imágenes', async () => {
    const c = (await (await handleCreate(await formReq('/api/admin/cards', 'POST', { title: 'A', price: '1000' }, { image: await png(), cookie: await cookie() }), deps)).json()).card
    const res = await handleDelete(await formReq(`/api/admin/cards/${c.id}`, 'DELETE', {}, { cookie: await cookie() }), c.id, deps)
    expect(res.status).toBe(200)
    expect(await deps.repo.get(c.id)).toBeNull()
    expect(await images.read(images.keyFromUrl(c.image_url)!)).toBeNull()
  })
})
