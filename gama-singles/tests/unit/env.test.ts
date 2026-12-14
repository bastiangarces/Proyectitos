import { describe, it, expect, afterEach } from 'vitest'
import { absoluteUrl } from '@/lib/env'

const prev = process.env.NEXT_PUBLIC_SITE_URL
afterEach(() => {
  process.env.NEXT_PUBLIC_SITE_URL = prev
})

describe('absoluteUrl', () => {
  it('usa solo el dominio del sitio: la ruta ya trae su prefijo (/Proyectitos)', () => {
    process.env.NEXT_PUBLIC_SITE_URL = 'https://gama.github.io/Proyectitos'
    expect(absoluteUrl('/Proyectitos/cartas/c-a/v-960.webp')).toBe('https://gama.github.io/Proyectitos/cartas/c-a/v-960.webp')
  })
  it('deja igual una URL que ya es absoluta (Supabase)', () => {
    expect(absoluteUrl('https://x.supabase.co/storage/v1/a.webp')).toBe('https://x.supabase.co/storage/v1/a.webp')
  })
})
