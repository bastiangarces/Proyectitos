import sharp from 'sharp'
import { VARIANT_WIDTHS, type VariantWidth } from './cards/variants'

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024
export const MAX_UPLOAD_LABEL = '8 MB'
/** Tope de megapíxeles: una foto de teléfono de 48 MP pasa; un PNG chico de 100 MP de puro blanco, no. */
export const MAX_INPUT_PIXELS = 80_000_000

export class ImageError extends Error {}

export type ImageKind = 'jpeg' | 'png' | 'webp' | 'heic'

/** Tipo real según los primeros bytes (magic numbers), sin mirar el nombre. */
export function sniffImageType(buf: Buffer): ImageKind | null {
  if (buf.length < 12) return null
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg'
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png'
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp'
  if (buf.toString('ascii', 4, 8) === 'ftyp') {
    const brand = buf.toString('ascii', 8, 12)
    if (['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1'].includes(brand)) return 'heic'
  }
  return null
}

async function heicToJpeg(buf: Buffer): Promise<Buffer> {
  const { default: convert } = await import('heic-convert')
  const out = await convert({ buffer: buf, format: 'JPEG', quality: 0.92 })
  return Buffer.from(out as Uint8Array)
}

/**
 * Valida (tipo real y tamaño), corrige la orientación y genera las variantes
 * WebP del catálogo. Lanza ImageError con un mensaje listo para mostrar.
 */
export async function processUpload(
  buf: Buffer,
): Promise<{ variants: { width: VariantWidth; data: Buffer }[] }> {
  if (buf.length > MAX_UPLOAD_BYTES) throw new ImageError(`La imagen pesa más de ${MAX_UPLOAD_LABEL}.`)
  const kind = sniffImageType(buf)
  if (!kind) throw new ImageError('El archivo no es una imagen válida. Usa JPG, PNG, WebP o HEIC.')

  let source = buf
  if (kind === 'heic') {
    try {
      source = await heicToJpeg(buf)
    } catch {
      throw new ImageError('No pudimos convertir la foto HEIC. Prueba exportarla como JPG.')
    }
  }

  try {
    // metadata() lee solo la cabecera: se revisa el tamaño antes de decodificar nada.
    const meta = await sharp(source).metadata()
    if (!meta.width || !meta.height) throw new Error('sin dimensiones')
    if (meta.width * meta.height > MAX_INPUT_PIXELS) {
      throw new ImageError('La foto es demasiado grande (más de 80 megapíxeles). Prueba con una foto normal del teléfono.')
    }
    const base = sharp(source, { failOn: 'error', limitInputPixels: MAX_INPUT_PIXELS }).rotate()
    const variants = await Promise.all(
      VARIANT_WIDTHS.map(async (width) => ({
        width,
        data: await base
          .clone()
          .resize({ width, withoutEnlargement: true })
          .webp({ quality: 82, effort: 4 })
          .toBuffer(),
      })),
    )
    return { variants }
  } catch (e) {
    if (e instanceof ImageError) throw e
    throw new ImageError('No pudimos leer la imagen. Puede estar dañada; prueba con otra foto.')
  }
}
