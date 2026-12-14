export const LOGIN_MAX_FAILS = 5
export const LOGIN_WINDOW_MS = 15 * 60 * 1000

export interface RateLimiter {
  check(ip: string): Promise<{ allowed: boolean; retryAfterSec: number }>
  fail(ip: string): Promise<void>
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
  const fails = new Map<string, number[]>()

  const recent = (ip: string) => {
    const cutoff = now() - windowMs
    const list = (fails.get(ip) ?? []).filter((t) => t > cutoff)
    if (list.length) fails.set(ip, list)
    else fails.delete(ip)
    return list
  }

  return {
    async check(ip) {
      const list = recent(ip)
      if (list.length < max) return { allowed: true, retryAfterSec: 0 }
      const retryAfterMs = list[0] + windowMs - now()
      return { allowed: false, retryAfterSec: Math.max(1, Math.ceil(retryAfterMs / 1000)) }
    },
    async fail(ip) {
      const list = recent(ip)
      list.push(now())
      fails.set(ip, list)
    },
    async reset(ip) {
      fails.delete(ip)
    },
  }
}
