import { parsePrice } from '../format'
import type { CardInput } from './types'

export const TITLE_MAX = 120
export const DESCRIPTION_MAX = 1000

export type CardErrors = Partial<Record<'title' | 'description' | 'price' | 'image', string>>

export function validateCardInput(raw: {
  title?: unknown
  description?: unknown
  price?: unknown
}): { ok: true; value: CardInput } | { ok: false; errors: CardErrors } {
  const errors: CardErrors = {}
  const title = typeof raw.title === 'string' ? raw.title.trim() : ''
  const description = typeof raw.description === 'string' ? raw.description.trim() : ''
  const price = typeof raw.price === 'string' || typeof raw.price === 'number' ? parsePrice(String(raw.price)) : null

  if (!title) errors.title = 'Escribe el título de la carta.'
  else if (title.length > TITLE_MAX) errors.title = `El título puede tener hasta ${TITLE_MAX} caracteres.`

  if (description.length > DESCRIPTION_MAX)
    errors.description = `La descripción puede tener hasta ${DESCRIPTION_MAX} caracteres.`

  if (price === null) errors.price = 'Escribe un precio válido en pesos, solo números.'

  if (Object.keys(errors).length) return { ok: false, errors }
  return { ok: true, value: { title, description, price_clp: price! } }
}
