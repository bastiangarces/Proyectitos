import { promises as fs } from 'node:fs'
import path from 'node:path'
import { isSafeKey, type ImageStore } from './types'

export const LOCAL_IMG_PREFIX = '/api/img/'

/** Imágenes en disco, servidas por app/api/img/[...key]. Solo desarrollo. */
export class LocalImageStore implements ImageStore {
  constructor(private dir: string) {}

  private resolve(key: string): string | null {
    if (!isSafeKey(key)) return null
    const full = path.resolve(this.dir, key)
    const root = path.resolve(this.dir) + path.sep
    return full.startsWith(root) ? full : null
  }

  async put(key: string, data: Buffer, _contentType: string) {
    const full = this.resolve(key)
    if (!full) throw new Error(`Clave de imagen inválida: ${key}`)
    await fs.mkdir(path.dirname(full), { recursive: true })
    await fs.writeFile(full, data)
    return LOCAL_IMG_PREFIX + key
  }

  async read(key: string): Promise<Buffer | null> {
    const full = this.resolve(key)
    if (!full) return null
    try {
      return await fs.readFile(full)
    } catch {
      return null
    }
  }

  async removePrefix(prefix: string) {
    const clean = prefix.replace(/\/+$/, '')
    const full = this.resolve(clean)
    if (!full) return
    await fs.rm(full, { recursive: true, force: true })
  }

  async remove(keys: string[]) {
    for (const k of keys) {
      const full = this.resolve(k)
      if (full) await fs.rm(full, { force: true })
    }
  }

  keyFromUrl(url: string) {
    return url.startsWith(LOCAL_IMG_PREFIX) ? url.slice(LOCAL_IMG_PREFIX.length) : null
  }
}
