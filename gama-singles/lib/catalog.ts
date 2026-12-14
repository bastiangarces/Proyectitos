import 'server-only'
import { getCardRepository } from './cards'
import type { Card } from './cards/types'

export type CatalogResult = { ok: true; cards: Card[] } | { ok: false }

/** Lista para la tienda. Un fallo se informa como error, nunca como catálogo vacío. */
export async function loadCatalog(): Promise<CatalogResult> {
  try {
    return { ok: true, cards: await getCardRepository().list() }
  } catch (e) {
    console.error('[catalogo]', e)
    return { ok: false }
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function loadCard(id: string): Promise<Card | null> {
  if (!UUID.test(id) && !/^demo-[a-z0-9-]+$/.test(id)) return null
  return getCardRepository().get(id)
}
