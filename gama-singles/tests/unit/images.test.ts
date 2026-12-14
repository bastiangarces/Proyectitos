import { describe, it, expect } from 'vitest'
import sharp from 'sharp'
import { sniffImageType, processUpload, ImageError, MAX_UPLOAD_BYTES } from '@/lib/images'

const solid = (w: number, h: number) => sharp({ create: { width: w, height: h, channels: 3, background: '#8F52E8' } })

describe('sniffImageType', () => {
  it('detecta por contenido, no por nombre', async () => {
    expect(sniffImageType(await solid(10, 10).png().toBuffer())).toBe('png')
    expect(sniffImageType(await solid(10, 10).jpeg().toBuffer())).toBe('jpeg')
    expect(sniffImageType(await solid(10, 10).webp().toBuffer())).toBe('webp')
    expect(sniffImageType(Buffer.from('esto no es una imagen pero se llama foto.jpg'))).toBeNull()
  })
  it('reconoce la cabecera ftyp de HEIC', () => {
    const heic = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypheic'), Buffer.alloc(16)])
    expect(sniffImageType(heic)).toBe('heic')
    const mif1 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypmif1'), Buffer.alloc(16)])
    expect(sniffImageType(mif1)).toBe('heic')
  })
})

describe('processUpload', () => {
  it('rechaza un archivo que no es imagen', async () => {
    await expect(processUpload(Buffer.from('hola'))).rejects.toThrow('El archivo no es una imagen válida')
    await expect(processUpload(Buffer.from('hola'))).rejects.toBeInstanceOf(ImageError)
  })
  it('rechaza más de 8 MB', async () => {
    const big = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(MAX_UPLOAD_BYTES)])
    await expect(processUpload(big)).rejects.toThrow('La imagen pesa más de 8 MB')
  })
  it('genera 3 variantes WebP de 480, 960 y 1600 px', async () => {
    const out = await processUpload(await solid(3000, 4000).jpeg().toBuffer())
    expect(out.variants.map((v) => v.width)).toEqual([480, 960, 1600])
    for (const v of out.variants) {
      const meta = await sharp(v.data).metadata()
      expect(meta.format).toBe('webp')
      expect(meta.width).toBe(v.width)
    }
  })
  it('no agranda una foto chica', async () => {
    const out = await processUpload(await solid(800, 1000).png().toBuffer())
    const widths = await Promise.all(out.variants.map(async (v) => (await sharp(v.data).metadata()).width))
    expect(widths).toEqual([480, 800, 800])
  })
  it('aplica la orientación EXIF', async () => {
    // 200x100 con orientación 6 (rotar 90°) → debe quedar vertical.
    const rotated = await solid(200, 100).jpeg().withMetadata({ orientation: 6 }).toBuffer()
    const out = await processUpload(rotated)
    const meta = await sharp(out.variants[0].data).metadata()
    expect(meta.height! > meta.width!).toBe(true)
  })
  it('rechaza una imagen de más de 80 megapíxeles (bomba de descompresión)', async () => {
    const huge = await sharp({ create: { width: 10000, height: 8100, channels: 3, background: '#fff' } }).png({ compressionLevel: 9 }).toBuffer()
    expect(huge.length).toBeLessThan(MAX_UPLOAD_BYTES)
    await expect(processUpload(huge)).rejects.toThrow(/demasiado grande/)
  }, 30000)
  it('rechaza una imagen corrupta con cabecera válida', async () => {
    const broken = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 7)])
    await expect(processUpload(broken)).rejects.toThrow('No pudimos leer la imagen')
  })
})
