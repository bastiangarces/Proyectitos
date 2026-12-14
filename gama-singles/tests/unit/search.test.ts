import { describe, it, expect } from 'vitest'
import { filterAndSort } from '@/lib/search'

const items = [
  { title: 'Pokémon Center Pikachu', price_clp: 5000, created_at: '2026-01-01T00:00:00Z' },
  { title: 'Charizard ex #199', price_clp: 45000, created_at: '2026-03-01T00:00:00Z' },
  { title: 'Moltres, Zapdos & Articuno GX', price_clp: 30000, created_at: '2026-02-01T00:00:00Z' },
]

describe('filterAndSort', () => {
  it('ignora tildes y mayúsculas al buscar', () => {
    expect(filterAndSort(items, 'POKEMON', 'nuevas').map((i) => i.price_clp)).toEqual([5000])
    expect(filterAndSort(items, 'zapdos', 'nuevas')).toHaveLength(1)
  })
  it('sin búsqueda devuelve todo, novedades primero', () => {
    expect(filterAndSort(items, '  ', 'nuevas').map((i) => i.price_clp)).toEqual([45000, 30000, 5000])
  })
  it('ordena por precio', () => {
    expect(filterAndSort(items, '', 'menor').map((i) => i.price_clp)).toEqual([5000, 30000, 45000])
    expect(filterAndSort(items, '', 'mayor').map((i) => i.price_clp)).toEqual([45000, 30000, 5000])
  })
  it('no muta el arreglo original', () => {
    const copy = [...items]
    filterAndSort(items, '', 'menor')
    expect(items).toEqual(copy)
  })
})
