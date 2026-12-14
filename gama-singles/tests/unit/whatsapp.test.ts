import { describe, it, expect } from 'vitest'
import { buildCardLink, GLOBAL_WHATSAPP_URL } from '@/lib/whatsapp'

describe('buildCardLink', () => {
  it('codifica el mensaje completo con título y precio formateado', () => {
    const title = 'Charizard ex #199 · "SV 151" & más 🔥'
    const url = buildCardLink(title, 12990)
    const prefix = 'https://wa.me/56981273047?text='
    expect(url.startsWith(prefix)).toBe(true)
    const encoded = url.slice(prefix.length)
    expect(encoded).not.toMatch(/[ "&#]/)
    expect(decodeURIComponent(encoded)).toBe(
      `Hola Gama Singles! Me interesa la carta "${title}" a $12.990. ¿Sigue disponible?`,
    )
  })
})

describe('GLOBAL_WHATSAPP_URL', () => {
  it('es exactamente el enlace global pedido', () => {
    expect(GLOBAL_WHATSAPP_URL).toBe(
      'https://wa.me/56981273047?text=Hola%20Gama%20Singles!%20Quiero%20consultar%20por%20cartas',
    )
  })
})
