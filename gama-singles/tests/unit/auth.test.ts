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
  it('bloquea tras 5 fallos y libera después de 15 minutos', async () => {
    let now = 1_000_000
    const rl = createMemoryRateLimiter({ now: () => now })
    for (let i = 0; i < 5; i++) {
      expect((await rl.check('1.2.3.4')).allowed).toBe(true)
      await rl.fail('1.2.3.4')
    }
    const blocked = await rl.check('1.2.3.4')
    expect(blocked.allowed).toBe(false)
    expect(blocked.retryAfterSec).toBeGreaterThan(0)
    expect((await rl.check('5.6.7.8')).allowed).toBe(true)
    now += 15 * 60 * 1000 + 1
    expect((await rl.check('1.2.3.4')).allowed).toBe(true)
  })
  it('reset limpia los fallos de una IP', async () => {
    const rl = createMemoryRateLimiter()
    for (let i = 0; i < 5; i++) await rl.fail('ip')
    await rl.reset('ip')
    expect((await rl.check('ip')).allowed).toBe(true)
  })
})
