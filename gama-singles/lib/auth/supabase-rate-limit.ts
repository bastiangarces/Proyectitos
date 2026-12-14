import type { SupabaseClient } from '@supabase/supabase-js'
import { LOGIN_MAX_FAILS, LOGIN_WINDOW_MS, type RateLimiter } from './rate-limit'

/**
 * Límite de intentos compartido entre instancias serverless, guardado en la
 * tabla `login_attempts` (ver supabase/schema.sql). Si Supabase falla, el
 * login se bloquea (falla cerrado) en vez de permitir intentos ilimitados.
 */
export function createSupabaseRateLimiter(
  db: SupabaseClient,
  opts: { max?: number; windowMs?: number; now?: () => number } = {},
): RateLimiter {
  const max = opts.max ?? LOGIN_MAX_FAILS
  const windowMs = opts.windowMs ?? LOGIN_WINDOW_MS
  const now = opts.now ?? Date.now

  return {
    async check(ip) {
      const since = new Date(now() - windowMs).toISOString()
      const { data, error } = await db
        .from('login_attempts')
        .select('at')
        .eq('ip', ip)
        .gt('at', since)
        .order('at', { ascending: true })
      if (error) return { allowed: false, retryAfterSec: 60 }
      const rows = (data ?? []) as { at: string }[]
      if (rows.length < max) return { allowed: true, retryAfterSec: 0 }
      const retryMs = Date.parse(rows[0].at) + windowMs - now()
      return { allowed: false, retryAfterSec: Math.max(1, Math.ceil(retryMs / 1000)) }
    },
    async fail(ip) {
      await db.from('login_attempts').insert({ ip, at: new Date(now()).toISOString() })
      // Limpieza oportunista de registros viejos.
      await db.from('login_attempts').delete().lt('at', new Date(now() - 24 * 3600 * 1000).toISOString())
    },
    async reset(ip) {
      await db.from('login_attempts').delete().eq('ip', ip)
    },
  }
}
