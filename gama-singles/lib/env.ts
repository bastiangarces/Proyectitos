import 'server-only'

export type Backend = 'local' | 'supabase'

export type ServerEnv = {
  adminUser: string
  adminHash: string
  sessionSecret: string
  backend: Backend
  supabaseUrl: string
  supabaseKey: string
  supabaseBucket: string
}

/** Lee la configuración del servidor. Nunca se importa desde el cliente. */
export function getEnv(): ServerEnv {
  const backend = process.env.DATA_BACKEND === 'supabase' ? 'supabase' : 'local'
  return {
    adminUser: process.env.ADMIN_USER ?? '',
    adminHash: process.env.ADMIN_PASSWORD_HASH ?? '',
    sessionSecret: process.env.SESSION_SECRET ?? '',
    backend,
    supabaseUrl: process.env.SUPABASE_URL ?? '',
    supabaseKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
    supabaseBucket: process.env.SUPABASE_BUCKET || 'cards',
  }
}

export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  return raw.replace(/\/+$/, '')
}

/** URL absoluta para metadatos (Open Graph, JSON-LD). Una ruta "/..." se cuelga del dominio del sitio. */
export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//.test(pathOrUrl)) return pathOrUrl
  return `${new URL(siteUrl()).origin}${pathOrUrl}`
}
