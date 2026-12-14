import { describe, it, expect, beforeEach } from 'vitest'
import { mkdtempSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { LocalCardRepository } from '@/lib/cards/local-repo'
import { SupabaseCardRepository } from '@/lib/cards/supabase-repo'
import { validateCardInput } from '@/lib/cards/validate'
import { LocalImageStore } from '@/lib/storage/local-store'
import { variantUrl } from '@/lib/cards/variants'

const base = { title: 'Charizard ex #199 · Scarlet & Violet 151', description: '🇪🇸 Español · NM', price_clp: 45000 }

describe('LocalCardRepository', () => {
  let repo: LocalCardRepository
  beforeEach(() => {
    repo = new LocalCardRepository(mkdtempSync(path.join(tmpdir(), 'gama-')))
  })

  it('crea, lista (más nuevas primero) y obtiene cartas', async () => {
    const a = await repo.create({ ...base, id: 'a', image_url: '/api/img/a/1-1600.webp' })
    await new Promise((r) => setTimeout(r, 5))
    const b = await repo.create({ ...base, title: 'Otra', id: 'b', image_url: '/api/img/b/1-1600.webp' })
    expect(a.created_at).toBe(a.updated_at)
    expect((await repo.list()).map((c) => c.id)).toEqual(['b', 'a'])
    expect((await repo.get('a'))?.title).toBe(base.title)
    expect(b.price_clp).toBe(45000)
  })

  it('actualiza solo lo enviado y cambia updated_at', async () => {
    const a = await repo.create({ ...base, id: 'a', image_url: 'x' })
    await new Promise((r) => setTimeout(r, 5))
    const u = await repo.update('a', { price_clp: 39990 })
    expect(u?.price_clp).toBe(39990)
    expect(u?.title).toBe(base.title)
    expect(u?.image_url).toBe('x')
    expect(u!.updated_at > a.updated_at).toBe(true)
    expect(await repo.update('no-existe', { price_clp: 1 })).toBeNull()
  })

  it('elimina y devuelve false si no existía', async () => {
    await repo.create({ ...base, id: 'a', image_url: 'x' })
    expect(await repo.remove('a')).toBe(true)
    expect(await repo.get('a')).toBeNull()
    expect(await repo.remove('a')).toBe(false)
  })

  it('sin archivo de datos lista vacío', async () => {
    expect(await repo.list()).toEqual([])
  })
})

describe('validateCardInput', () => {
  it('acepta datos válidos y normaliza el precio', () => {
    const r = validateCardInput({ title: '  Charizard  ', description: ' NM ', price: '$12.990' })
    expect(r).toEqual({ ok: true, value: { title: 'Charizard', description: 'NM', price_clp: 12990 } })
  })
  it('exige título y precio válido', () => {
    const r = validateCardInput({ title: '   ', description: '', price: '0' })
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.errors.title).toBe('Escribe el título de la carta.')
      expect(r.errors.price).toBe('Escribe un precio válido en pesos, solo números.')
    }
  })
  it('limita el largo del título y de la descripción', () => {
    const r = validateCardInput({ title: 'a'.repeat(121), description: 'b'.repeat(1001), price: '1000' })
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.errors.title).toMatch(/120/)
      expect(r.errors.description).toMatch(/1000/)
    }
  })
  it('la descripción es opcional', () => {
    const r = validateCardInput({ title: 'X', price: '1000' })
    expect(r.ok && r.value.description).toBe('')
  })
})

describe('LocalImageStore', () => {
  it('guarda, sirve por URL y borra por prefijo', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'gama-img-'))
    const store = new LocalImageStore(dir)
    const url = await store.put('abc/1-480.webp', Buffer.from('hola'), 'image/webp')
    expect(url).toBe('/api/img/abc/1-480.webp')
    expect(store.keyFromUrl(url)).toBe('abc/1-480.webp')
    expect((await store.read('abc/1-480.webp'))?.toString()).toBe('hola')
    await store.removePrefix('abc/')
    expect(existsSync(path.join(dir, 'abc'))).toBe(false)
  })
  it('no permite salir del directorio con ../', async () => {
    const store = new LocalImageStore(mkdtempSync(path.join(tmpdir(), 'gama-img-')))
    expect(await store.read('../../etc/passwd')).toBeNull()
    await expect(store.put('../x.webp', Buffer.from('x'), 'image/webp')).rejects.toThrow()
  })
})

describe('variantUrl', () => {
  it('cambia el ancho en la convención <...>-<w>.webp', () => {
    expect(variantUrl('/api/img/a/17-1600.webp', 480)).toBe('/api/img/a/17-480.webp')
    expect(variantUrl('https://x.supabase.co/storage/v1/object/public/cards/a/17-1600.webp', 960)).toBe(
      'https://x.supabase.co/storage/v1/object/public/cards/a/17-960.webp',
    )
  })
  it('deja intacta una URL que no sigue la convención', () => {
    expect(variantUrl('/foto.jpg', 480)).toBe('/foto.jpg')
  })
})

/** Cliente falso mínimo con la forma del query builder de supabase-js. */
function fakeSupabase() {
  const rows: Record<string, any>[] = []
  const from = (table: string) => {
    expect(table).toBe('cards')
    const q: any = { _filters: [] as [string, any][], _op: 'select', _payload: null, _order: null }
    const apply = () => rows.filter((r) => q._filters.every(([k, v]: [string, any]) => r[k] === v))
    const exec = () => {
      if (q._op === 'insert') {
        const now = new Date().toISOString()
        const row = { created_at: now, updated_at: now, ...q._payload }
        rows.push(row)
        return { data: [row], error: null }
      }
      if (q._op === 'update') {
        const hit = apply()
        hit.forEach((r) => Object.assign(r, q._payload))
        return { data: hit, error: null }
      }
      if (q._op === 'delete') {
        const hit = apply()
        hit.forEach((r) => rows.splice(rows.indexOf(r), 1))
        return { data: hit, error: null }
      }
      let out = apply()
      if (q._order) out = [...out].sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
      return { data: out, error: null }
    }
    Object.assign(q, {
      select: () => q,
      insert: (p: any) => ((q._op = 'insert'), (q._payload = p), q),
      update: (p: any) => ((q._op = 'update'), (q._payload = p), q),
      delete: () => ((q._op = 'delete'), q),
      eq: (k: string, v: any) => (q._filters.push([k, v]), q),
      order: () => ((q._order = true), q),
      maybeSingle: async () => {
        const r = exec()
        return { data: r.data[0] ?? null, error: null }
      },
      single: async () => {
        const r = exec()
        return { data: r.data[0], error: null }
      },
      then: (res: any, rej: any) => Promise.resolve(exec()).then(res, rej),
    })
    return q
  }
  return { from, rows }
}

describe('SupabaseCardRepository', () => {
  it('cumple el mismo contrato que el repositorio local', async () => {
    const fake = fakeSupabase()
    const repo = new SupabaseCardRepository(fake as any)
    const c = await repo.create({ ...base, id: 'a', image_url: 'x' })
    expect(c.id).toBe('a')
    expect((await repo.list()).map((r) => r.id)).toEqual(['a'])
    expect((await repo.update('a', { title: 'Nuevo' }))?.title).toBe('Nuevo')
    expect(await repo.update('zz', { title: 'x' })).toBeNull()
    expect(await repo.remove('a')).toBe(true)
    expect(await repo.remove('a')).toBe(false)
    expect(await repo.get('a')).toBeNull()
  })
})
