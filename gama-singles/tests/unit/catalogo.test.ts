import { describe, it, expect } from 'vitest'
// @ts-expect-error: módulo .mjs sin tipos (lo usa el build de GitHub Pages)
import { parseCatalogo } from '../../scripts/pages/catalogo.mjs'
import { isCardId } from '@/lib/catalog'

const fotos = new Set(['charizard-ex.jpg', 'Trio GX.PNG'])
const json = (v: unknown) => JSON.stringify(v)

describe('parseCatalogo (catalogo/cartas.json para GitHub Pages)', () => {
  it('convierte cada entrada en una carta con id estable sacado del nombre de la foto', () => {
    const r = parseCatalogo(
      json([{ foto: 'charizard-ex.jpg', titulo: '🔥 Charizard ex #199', descripcion: '🇪🇸 Español · NM', precio: 74990 }]),
      fotos,
    )
    expect(r.errores).toEqual([])
    expect(r.cartas).toHaveLength(1)
    expect(r.cartas[0]).toMatchObject({
      id: 'c-charizard-ex',
      foto: 'charizard-ex.jpg',
      title: '🔥 Charizard ex #199',
      description: '🇪🇸 Español · NM',
      price_clp: 74990,
    })
    expect(isCardId(r.cartas[0].id)).toBe(true)
  })

  it('acepta el precio escrito con puntos, como "29.990"', () => {
    const r = parseCatalogo(json([{ foto: 'charizard-ex.jpg', titulo: 'X', precio: '29.990' }]), fotos)
    expect(r.cartas[0].price_clp).toBe(29990)
  })

  it('normaliza nombres de foto con espacios y mayúsculas en el id', () => {
    const r = parseCatalogo(json([{ foto: 'Trio GX.PNG', titulo: 'Trío', precio: 1000 }]), fotos)
    expect(r.cartas[0].id).toBe('c-trio-gx')
  })

  it('la primera de la lista es la más nueva', () => {
    const r = parseCatalogo(
      json([
        { foto: 'charizard-ex.jpg', titulo: 'Primera', precio: 1000 },
        { foto: 'Trio GX.PNG', titulo: 'Segunda', precio: 1000 },
      ]),
      fotos,
    )
    expect(Date.parse(r.cartas[0].created_at)).toBeGreaterThan(Date.parse(r.cartas[1].created_at))
  })

  it('salta las entradas con "publicar": false', () => {
    const r = parseCatalogo(json([{ foto: 'charizard-ex.jpg', titulo: 'X', precio: 1000, publicar: false }]), fotos)
    expect(r.errores).toEqual([])
    expect(r.cartas).toEqual([])
  })

  it('una carta sin publicar puede tener el precio pendiente (0)', () => {
    const r = parseCatalogo(json([{ foto: 'charizard-ex.jpg', titulo: 'X', precio: 0, publicar: false }]), fotos)
    expect(r.errores).toEqual([])
  })

  it('explica en español qué entrada está mal y por qué', () => {
    const r = parseCatalogo(
      json([
        { foto: 'no-existe.jpg', titulo: 'A', precio: 1000 },
        { foto: 'b.jpg', titulo: '', precio: 1000 },
        { foto: 'c.jpg', titulo: 'C', precio: 0 },
        { foto: 'd.jpg', titulo: 'x'.repeat(121), precio: 1000 },
      ]),
      new Set(['b.jpg', 'c.jpg', 'd.jpg']),
    )
    expect(r.errores).toEqual([
      'Carta 1: no encuentro la foto "no-existe.jpg" en catalogo/fotos.',
      'Carta 2: falta el título.',
      'Carta 3: el precio tiene que ser un número mayor que 0, por ejemplo 29990.',
      'Carta 4: el título puede tener hasta 120 caracteres.',
    ])
  })

  it('avisa si dos cartas usan la misma foto', () => {
    const r = parseCatalogo(
      json([
        { foto: 'charizard-ex.jpg', titulo: 'A', precio: 1000 },
        { foto: 'charizard-ex.jpg', titulo: 'B', precio: 1000 },
      ]),
      fotos,
    )
    expect(r.errores).toEqual(['Carta 2: la foto "charizard-ex.jpg" ya la usa otra carta.'])
  })

  it('avisa si el archivo no es JSON válido', () => {
    const r = parseCatalogo('[{ "foto": "a.jpg", }]', fotos)
    expect(r.errores[0]).toMatch(/^catalogo\/cartas\.json no es válido/)
  })
})

describe('isCardId', () => {
  it('acepta UUID, demo- y c-, y rechaza lo demás', () => {
    expect(isCardId('9981add9-81d0-47ab-847e-4322de96e9df')).toBe(true)
    expect(isCardId('demo-1')).toBe(true)
    expect(isCardId('c-charizard-ex')).toBe(true)
    expect(isCardId('../etc/passwd')).toBe(false)
    expect(isCardId('c-')).toBe(false)
  })
})
