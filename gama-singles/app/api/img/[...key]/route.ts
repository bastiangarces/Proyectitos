import { getEnv } from '@/lib/env'
import path from 'node:path'
import { localDataDir } from '@/lib/cards'
import { LocalImageStore } from '@/lib/storage/local-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Sirve las imágenes del modo local. En Supabase las sirve su CDN. */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  if (getEnv().backend !== 'local') return new Response('No encontrado', { status: 404 })
  // Instancia propia: las páginas y los route handlers se empaquetan por separado,
  // así que no se comparte la clase con el backend cacheado.
  const store = new LocalImageStore(path.join(localDataDir(), 'uploads'))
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
