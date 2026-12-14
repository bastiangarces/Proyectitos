import { SESSION_COOKIE, sessionCookieOptions, verifySessionToken } from './session'

export function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.get('cookie')
  if (!header) return undefined
  for (const part of header.split(';')) {
    const i = part.indexOf('=')
    if (i < 0) continue
    if (part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim())
  }
  return undefined
}

export async function hasSession(req: Request, secret: string): Promise<boolean> {
  return verifySessionToken(readCookie(req, SESSION_COOKIE), secret)
}

/**
 * Protección CSRF básica para escrituras: el header Origin debe coincidir con
 * el host de la petición. Sin Origin, solo se acepta si el navegador declara
 * Sec-Fetch-Site: same-origin.
 */
export function isSameOrigin(req: Request): boolean {
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? new URL(req.url).host
  const origin = req.headers.get('origin')
  if (!origin) return req.headers.get('sec-fetch-site') === 'same-origin'
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

/** Primera IP de x-forwarded-for (la del cliente según el proxy de Vercel). */
export function clientIp(req: Request): string {
  const xff = req.headers.get('x-forwarded-for')
  const first = xff?.split(',')[0]?.trim()
  return first || req.headers.get('x-real-ip') || 'local'
}

export function serializeSessionCookie(value: string, maxAge?: number): string {
  const o = sessionCookieOptions(maxAge)
  const parts = [`${SESSION_COOKIE}=${value}`, `Path=${o.path}`, `Max-Age=${o.maxAge}`, 'HttpOnly', 'SameSite=Lax']
  if (o.secure) parts.push('Secure')
  return parts.join('; ')
}
