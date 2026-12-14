export interface ImageStore {
  /** Guarda el archivo y devuelve su URL pública. */
  put(key: string, data: Buffer, contentType: string): Promise<string>
  /** Borra todo lo que empiece con el prefijo (por ejemplo, "<id-carta>/"). */
  removePrefix(prefix: string): Promise<void>
  /** Borra claves puntuales (variantes de una imagen reemplazada). */
  remove(keys: string[]): Promise<void>
  /** Inverso de put: de URL pública a clave. null si no es de este store. */
  keyFromUrl(url: string): string | null
}

/** Las claves válidas son "<segmento>/<archivo>.webp" sin "..", ni rutas absolutas. */
export function isSafeKey(key: string): boolean {
  return /^[A-Za-z0-9_-]+(\/[A-Za-z0-9_.-]+)*$/.test(key) && !key.split('/').includes('..')
}
