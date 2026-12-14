import type { SupabaseClient } from '@supabase/supabase-js'
import { isSafeKey, type ImageStore } from './types'

/** Imágenes en un bucket público de Supabase Storage. */
export class SupabaseImageStore implements ImageStore {
  constructor(
    private db: SupabaseClient,
    private bucket: string,
  ) {}

  private get storage() {
    return this.db.storage.from(this.bucket)
  }

  async put(key: string, data: Buffer, contentType: string) {
    if (!isSafeKey(key)) throw new Error(`Clave de imagen inválida: ${key}`)
    const { error } = await this.storage.upload(key, data, {
      contentType,
      cacheControl: '31536000',
      upsert: false,
    })
    if (error) throw new Error(`Supabase Storage: ${error.message}`)
    return this.storage.getPublicUrl(key).data.publicUrl
  }

  async removePrefix(prefix: string) {
    const folder = prefix.replace(/\/+$/, '')
    const { data, error } = await this.storage.list(folder, { limit: 1000 })
    if (error) throw new Error(`Supabase Storage: ${error.message}`)
    const keys = (data ?? []).map((f) => `${folder}/${f.name}`)
    if (keys.length) await this.remove(keys)
  }

  async remove(keys: string[]) {
    if (!keys.length) return
    const { error } = await this.storage.remove(keys)
    if (error) throw new Error(`Supabase Storage: ${error.message}`)
  }

  keyFromUrl(url: string) {
    const marker = `/storage/v1/object/public/${this.bucket}/`
    const i = url.indexOf(marker)
    return i >= 0 ? url.slice(i + marker.length) : null
  }
}
