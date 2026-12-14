import type { SupabaseClient } from '@supabase/supabase-js'
import type { Card, CardPatch, CardRepository, NewCard } from './types'

const COLUMNS = 'id,title,description,price_clp,image_url,created_at,updated_at'

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(`Supabase: ${res.error.message}`)
  return res.data
}

/** Repositorio sobre la tabla `cards` de Supabase (ver supabase/schema.sql). */
export class SupabaseCardRepository implements CardRepository {
  constructor(private db: SupabaseClient) {}

  async list() {
    const res = await this.db.from('cards').select(COLUMNS).order('created_at', { ascending: false })
    return (check(res) ?? []) as Card[]
  }

  async get(id: string) {
    const res = await this.db.from('cards').select(COLUMNS).eq('id', id).maybeSingle()
    return (check(res) ?? null) as Card | null
  }

  async create(c: NewCard) {
    const res = await this.db.from('cards').insert(c).select(COLUMNS).single()
    return check(res) as Card
  }

  async update(id: string, patch: CardPatch) {
    const clean = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined))
    const res = await this.db
      .from('cards')
      .update({ ...clean, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select(COLUMNS)
      .maybeSingle()
    return (check(res) ?? null) as Card | null
  }

  async remove(id: string) {
    const res = await this.db.from('cards').delete().eq('id', id).select('id')
    return ((check(res) as unknown[]) ?? []).length > 0
  }
}
