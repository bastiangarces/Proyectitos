import type { MetadataRoute } from 'next'
import { loadCatalog } from '@/lib/catalog'

export const dynamic = 'force-dynamic'

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '')

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const result = await loadCatalog()
  const cards = result.ok ? result.cards : []
  return [
    { url: `${siteUrl}/`, changeFrequency: 'daily', priority: 1 },
    ...cards.map((c) => ({
      url: `${siteUrl}/carta/${c.id}`,
      lastModified: new Date(c.updated_at),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ]
}
