import 'server-only'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getEnv } from '../env'
import { SESSION_COOKIE, verifySessionToken } from './session'

/** ¿Hay una sesión de administrador válida? Se verifica la firma en el servidor. */
export async function isAdmin(): Promise<boolean> {
  const env = getEnv()
  if (env.sessionSecret.length < 32) return false
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  return verifySessionToken(token, env.sessionSecret)
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect('/gamaadmin/login')
}
