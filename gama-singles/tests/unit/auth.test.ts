import { describe, it, expect, vi } from 'vitest'
import bcrypt from 'bcryptjs'
import { verifyCredentials } from '@/lib/auth/credentials'
import { createSessionToken, verifySessionToken } from '@/lib/auth/session'
import { createMemoryRateLimiter } from '@/lib/auth/rate-limit'

const PASSWORD = 'clave-de-prueba-123'
const hash = bcrypt.hashSync(PASSWORD, 4)
const cfg = { user: 'gama', hash }
const SECRET = 'x'.repeat(48)

describe('verifyCredentials', () => {
  it('acepta usuario y contraseña correctos', async () => {
    expect(await verifyCredentials('gama', PASSWORD, cfg)).toBe(true)
  })
  it('rechaza contraseña incorrecta', async () => {
    expect(await verifyCredentials('gama', 'otra', cfg)).toBe(false)
  })
  it('rechaza usuario incorrecto aunque la contraseña sea la correcta, y aun así compara con bcrypt', async () => {
    const spy = vi.spyOn(bcrypt, 'compare')
    expect(await verifyCredentials('otro', PASSWORD, cfg)).toBe(false)
    expect(spy).toHaveBeenCalledTimes(1)
    spy.mockRestore()
  })
  it('rechaza si falta configuración', async () => {
    expect(await verifyCredentials('gama', PASSWORD, { user: '', hash: '' })).toBe(false)
  })
})

describe('session token', () => {
  it('un token recién creado es válido', async () => {
    const t = await createSessionToken(SECRET)
    expect(await verifySessionToken(t, SECRET)).toBe(true)
  })
  it('un token alterado es inválido', async () => {
    const t = await createSessionToken(SECRET)
    const last = t.at(-2) === 'A' ? 'B' : 'A'
    const tampered = t.slice(0, -2) + last + t.slice(-1)
    expect(await verifySessionToken(tampered, SECRET)).toBe(false)
  })
  it('un token firmado con otro secreto es inválido', async () => {
    const t = await createSessionToken('y'.repeat(48))
    expect(await verifySessionToken(t, SECRET)).toBe(false)
  })
  it('un token de hace 8 días está vencido', async () => {
    const t = await createSessionToken(SECRET, Date.now() - 8 * 24 * 3600 * 1000)
    expect(await verifySessionToken(t, SECRET)).toBe(false)
  })
  it('undefined o basura no son sesión', async () => {
    expect(await verifySessionToken(undefined, SECRET)).toBe(false)
    expect(await verifySessionToken('basura', SECRET)).toBe(false)
  })
  it('no firma con un secreto corto', async () => {
    await expect(createSessionToken('corto')).rejects.toThrow()
  })
})

describe('memory rate limiter', () => {
  it('permite 5 intentos, bloquea el sexto y libera después de 15 minutos', async () => {
    let now = 1_000_000
    const rl = createMemoryRateLimiter({ now: () => now })
    for (let i = 0; i < 5; i++) expect((await rl.attempt('1.2.3.4')).allowed).toBe(true)
    const blocked = await rl.attempt('1.2.3.4')
    expect(blocked.allowed).toBe(false)
    expect(blocked.retryAfterSec).toBeGreaterThan(0)
    expect((await rl.attempt('5.6.7.8')).allowed).toBe(true)
    now += 15 * 60 * 1000 + 1
    expect((await rl.attempt('1.2.3.4')).allowed).toBe(true)
  })
  it('10 intentos simultáneos: solo 5 pasan', async () => {
    const rl = createMemoryRateLimiter()
    const res = await Promise.all(Array.from({ length: 10 }, () => rl.attempt('ip')))
    expect(res.filter((r) => r.allowed)).toHaveLength(5)
  })
  it('reset limpia los intentos de una IP', async () => {
    const rl = createMemoryRateLimiter()
    for (let i = 0; i < 5; i++) await rl.attempt('ip')
    await rl.reset('ip')
    expect((await rl.attempt('ip')).allowed).toBe(true)
  })
})

import { createSupabaseRateLimiter } from '@/lib/auth/supabase-rate-limit'

function fakeAttemptsDb() {
  const rows: { ip: string; at: string }[] = []
  return {
    rows,
    from(table: string) {
      expect(table).toBe('login_attempts')
      const f: { ip?: string; gt?: string; lt?: string } = {}
      let op = 'select'
      const q: any = {
        select: () => q,
        insert: (r: any) => ((op = 'insert'), rows.push(r), q),
        delete: () => ((op = 'delete'), q),
        eq: (_k: string, v: string) => ((f.ip = v), q),
        gt: (_k: string, v: string) => ((f.gt = v), q),
        lt: (_k: string, v: string) => ((f.lt = v), q),
        order: () => q,
        then: (res: any) => {
          const hit = rows.filter((r) => (!f.ip || r.ip === f.ip) && (!f.gt || r.at > f.gt) && (!f.lt || r.at < f.lt))
          if (op === 'delete') hit.forEach((r) => rows.splice(rows.indexOf(r), 1))
          return Promise.resolve({ data: op === 'select' ? hit.sort((a, b) => a.at.localeCompare(b.at)) : null, error: null }).then(res)
        },
      }
      return q
    },
  }
}

describe('supabase rate limiter', () => {
  it('bloquea tras 5 fallos dentro de la ventana y reset libera', async () => {
    let now = Date.parse('2026-12-14T12:00:00Z')
    const db = fakeAttemptsDb()
    const rl = createSupabaseRateLimiter(db as any, { now: () => now })
    for (let i = 0; i < 5; i++) expect((await rl.attempt('9.9.9.9')).allowed).toBe(true)
    expect((await rl.attempt('9.9.9.9')).allowed).toBe(false)
    now += 15 * 60 * 1000 + 1000
    expect((await rl.attempt('9.9.9.9')).allowed).toBe(true)
    await rl.reset('9.9.9.9')
    expect((await rl.attempt('9.9.9.9')).allowed).toBe(true)
  })
  it('10 intentos simultáneos contra la tabla: como máximo 5 pasan', async () => {
    const db = fakeAttemptsDb()
    const rl = createSupabaseRateLimiter(db as any)
    const res = await Promise.all(Array.from({ length: 10 }, () => rl.attempt('8.8.8.8')))
    expect(res.filter((r) => r.allowed).length).toBeLessThanOrEqual(5)
  })
})
