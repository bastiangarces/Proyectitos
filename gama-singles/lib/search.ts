export type Orden = 'nuevas' | 'menor' | 'mayor'

export const ORDENES: { value: Orden; label: string }[] = [
  { value: 'nuevas', label: 'Más nuevas' },
  { value: 'menor', label: 'Menor precio' },
  { value: 'mayor', label: 'Mayor precio' },
]

export function parseOrden(v: string | null | undefined): Orden {
  return v === 'menor' || v === 'mayor' ? v : 'nuevas'
}

/** Minúsculas y sin tildes: "Pokémon" → "pokemon". */
export function normalizeText(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}

type Sortable = { title: string; price_clp: number; created_at: string }

export function filterAndSort<T extends Sortable>(items: T[], q: string, orden: Orden): T[] {
  const terms = normalizeText(q).split(/\s+/).filter(Boolean)
  const filtered = terms.length
    ? items.filter((it) => {
        const t = normalizeText(it.title)
        return terms.every((term) => t.includes(term))
      })
    : [...items]
  const cmp: Record<Orden, (a: T, b: T) => number> = {
    nuevas: (a, b) => b.created_at.localeCompare(a.created_at),
    menor: (a, b) => a.price_clp - b.price_clp,
    mayor: (a, b) => b.price_clp - a.price_clp,
  }
  return filtered.sort(cmp[orden])
}
