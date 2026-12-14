import { getEnv } from '@/lib/env'
import { getImageStore } from '@/lib/cards'
import { LocalImageStore } from '@/lib/storage/local-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Sirve las imágenes del modo local. En Supabase las sirve su CDN. */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  if (getEnv().backend !== 'local') return new Response('No encontrado', { status: 404 })
  const store = getImageStore()
  if (!(store instanceof LocalImageStore)) return new Response('No encontrado', { status: 404 })
  const { key } = await params
  const data = await store.read(key.join('/'))
  if (!data || !key.at(-1)?.endsWith('.webp')) return new Response('No encontrado', { status: 404 })
  return new Response(new Uint8Array(data), {
    headers: {
      'content-type': 'image/webp',
      // El nombre incluye una versión, así que el archivo nunca cambia.
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
    },
  })
}
