import { promises as fs } from 'node:fs'
import path from 'node:path'
import type { Card, CardPatch, CardRepository, NewCard } from './types'

/**
 * Repositorio en un archivo JSON. Solo para desarrollo local: en Vercel el
 * disco es efímero y se pierde en cada despliegue.
 */
export class LocalCardRepository implements CardRepository {
  private file: string
  private queue: Promise<unknown> = Promise.resolve()

  constructor(dir: string) {
    this.file = path.join(dir, 'cards.json')
  }

  private async readAll(): Promise<Card[]> {
    try {
      return JSON.parse(await fs.readFile(this.file, 'utf8')) as Card[]
    } catch (e: any) {
      if (e?.code === 'ENOENT') return []
      throw e
    }
  }

  private async writeAll(cards: Card[]) {
    await fs.mkdir(path.dirname(this.file), { recursive: true })
    const tmp = `${this.file}.${process.pid}.${Date.now()}.tmp`
    await fs.writeFile(tmp, JSON.stringify(cards, null, 2))
    await fs.rename(tmp, this.file)
  }

  /** Serializa las escrituras para que dos peticiones no se pisen. */
  private mutate<T>(fn: (cards: Card[]) => { cards: Card[]; result: T }): Promise<T> {
    const run = this.queue.then(async () => {
      const { cards, result } = fn(await this.readAll())
      await this.writeAll(cards)
      return result
    })
    this.queue = run.catch(() => undefined)
    return run
  }

  async list() {
    const cards = await this.readAll()
    return cards.sort((a, b) => b.created_at.localeCompare(a.created_at))
  }

  async get(id: string) {
    return (await this.readAll()).find((c) => c.id === id) ?? null
  }

  create(c: NewCard) {
    return this.mutate((cards) => {
      const now = new Date().toISOString()
      const card: Card = { ...c, created_at: now, updated_at: now }
      return { cards: [...cards, card], result: card }
    })
  }

  update(id: string, patch: CardPatch) {
    return this.mutate((cards) => {
      const i = cards.findIndex((c) => c.id === id)
      if (i < 0) return { cards, result: null }
      const clean = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined))
      const card = { ...cards[i], ...clean, updated_at: new Date().toISOString() }
      const next = [...cards]
      next[i] = card
      return { cards: next, result: card }
    })
  }

  remove(id: string) {
    return this.mutate((cards) => {
      const next = cards.filter((c) => c.id !== id)
      return { cards: next, result: next.length !== cards.length }
    })
  }
}
