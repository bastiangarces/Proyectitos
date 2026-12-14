import { createHash, timingSafeEqual } from 'node:crypto'
import bcrypt from 'bcryptjs'

function sha256(s: string): Buffer {
  return createHash('sha256').update(s, 'utf8').digest()
}

/**
 * Verifica usuario y contraseña solo en el servidor.
 * - El usuario se compara en tiempo constante (sobre hashes de largo fijo).
 * - bcrypt se ejecuta SIEMPRE, aunque el usuario no coincida, para que el
 *   tiempo de respuesta no revele cuál de los dos datos falló.
 */
export async function verifyCredentials(
  user: string,
  password: string,
  cfg: { user: string; hash: string },
): Promise<boolean> {
  if (!cfg.user || !cfg.hash) return false
  const userOk = timingSafeEqual(sha256(String(user ?? '')), sha256(cfg.user))
  let passOk = false
  try {
    passOk = await bcrypt.compare(String(password ?? ''), cfg.hash)
  } catch {
    passOk = false
  }
  return userOk && passOk
}
