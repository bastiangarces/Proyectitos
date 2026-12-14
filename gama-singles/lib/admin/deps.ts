import 'server-only'
import { revalidatePath } from 'next/cache'
import { getEnv } from '../env'
import { getBackend } from '../cards'
import type { AdminDeps } from './handlers'

export function adminConfigured(): boolean {
  const env = getEnv()
  return Boolean(env.adminUser && env.adminHash && env.sessionSecret.length >= 32)
}

export function getAdminDeps(): AdminDeps {
  const env = getEnv()
  const { repo, images, limiter } = getBackend()
  return {
    auth: { user: env.adminUser, hash: env.adminHash, secret: env.sessionSecret },
    repo,
    images,
    limiter,
    revalidate: (p) => {
      try {
        revalidatePath(p)
      } catch {
        // Fuera del contexto de Next (scripts) no hay nada que revalidar.
      }
    },
  }
}

export const notConfigured = () =>
  new Response(
    JSON.stringify({ error: 'El panel no está configurado. Revisa ADMIN_USER, ADMIN_PASSWORD_HASH y SESSION_SECRET.' }),
    { status: 503, headers: { 'content-type': 'application/json; charset=utf-8' } },
  )

export const serverError = () =>
  new Response(JSON.stringify({ error: 'Algo falló en el servidor. Intenta de nuevo en un momento.' }), {
    status: 500,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })

/** Envuelve un handler: configuración faltante → 503, excepción → 500 genérico. */
export async function run(fn: (deps: AdminDeps) => Promise<Response>): Promise<Response> {
  if (!adminConfigured()) return notConfigured()
  try {
    return await fn(getAdminDeps())
  } catch (e) {
    console.error('[gamaadmin]', e)
    return serverError()
  }
}
