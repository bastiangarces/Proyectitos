import { SignJWT, jwtVerify } from 'jose'

export const SESSION_COOKIE = 'gama_session'
export const SESSION_MAX_AGE = 7 * 24 * 60 * 60 // 7 días, en segundos

const ISSUER = 'gama-singles'
const AUDIENCE = 'gamaadmin'

function key(secret: string): Uint8Array {
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET debe tener al menos 32 caracteres')
  }
  return new TextEncoder().encode(secret)
}

export async function createSessionToken(secret: string, now: number = Date.now()): Promise<string> {
  const iat = Math.floor(now / 1000)
  return new SignJWT({ role: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt(iat)
    .setExpirationTime(iat + SESSION_MAX_AGE)
    .sign(key(secret))
}

export async function verifySessionToken(token: string | undefined, secret: string): Promise<boolean> {
  if (!token) return false
  try {
    const { payload } = await jwtVerify(token, key(secret), {
      algorithms: ['HS256'],
      issuer: ISSUER,
      audience: AUDIENCE,
    })
    return payload.role === 'admin'
  } catch {
    return false
  }
}

export function sessionCookieOptions(maxAge: number = SESSION_MAX_AGE) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
  }
}
