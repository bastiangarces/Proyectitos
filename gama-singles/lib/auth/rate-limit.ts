export const LOGIN_MAX_FAILS = 5
export const LOGIN_WINDOW_MS = 15 * 60 * 1000

export type AttemptResult = { allowed: boolean; retryAfterSec: number }

/**
 * Cada intento de login se registra ANTES de verificar la contraseña, y un
 * login correcto limpia el registro. Así, muchos intentos en paralelo no
 * pueden pasar todos antes de que se anote el primer fallo.
 */
export interface RateLimiter {
  attempt(ip: string): Promise<AttemptResult>
  reset(ip: string): Promise<void>
}

type Opts = { max?: number; windowMs?: number; now?: () => number }

/**
 * Límite de intentos en memoria. Sirve en local y en un solo servidor.
 * En serverless (Vercel) cada instancia tiene su memoria, por eso en
 * producción se usa el limitador sobre Supabase (ver supabase-rate-limit.ts).
 */
export function createMemoryRateLimiter(opts: Opts = {}): RateLimiter {
  const max = opts.max ?? LOGIN_MAX_FAILS
  const windowMs = opts.windowMs ?? LOGIN_WINDOW_MS
  const now = opts.now ?? Date.now
  const attempts = new Map<string, number[]>()

  return {
    // Sin await adentro: leer y anotar ocurre de una vez, sin carreras.
    async attempt(ip) {
      const t = now()
      const list = (attempts.get(ip) ?? []).filter((at) => at > t - windowMs)
      if (list.length >= max) {
        attempts.set(ip, list)
        return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((list[0] + windowMs - t) / 1000)) }
      }
      list.push(t)
      attempts.set(ip, list)
      return { allowed: true, retryAfterSec: 0 }
    },
    async reset(ip) {
      attempts.delete(ip)
    },
  }
}
