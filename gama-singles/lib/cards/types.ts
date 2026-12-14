export type Card = {
  id: string
  title: string
  description: string
  price_clp: number
  image_url: string
  created_at: string
  updated_at: string
}

export type CardInput = {
  title: string
  description: string
  price_clp: number
}

export type NewCard = CardInput & { id: string; image_url: string }
export type CardPatch = Partial<CardInput> & { image_url?: string }

export interface CardRepository {
  list(): Promise<Card[]>
  get(id: string): Promise<Card | null>
  create(c: NewCard): Promise<Card>
  update(id: string, patch: CardPatch): Promise<Card | null>
  remove(id: string): Promise<boolean>
}
