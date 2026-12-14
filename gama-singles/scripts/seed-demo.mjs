#!/usr/bin/env node
// Carga 3 cartas de DEMOSTRACIÓN en el modo local (data/), con las fotos
// reales del Instagram de Gama Singles que están en catalogo/fotos/.
// Los PRECIOS SON DE EJEMPLO: no son precios reales del dueño.
// Solo funciona con DATA_BACKEND=local (no toca Supabase).
import { randomUUID } from 'node:crypto'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

if (process.env.DATA_BACKEND === 'supabase') {
  console.error('seed:demo es solo para el modo local. Quita DATA_BACKEND=supabase.')
  process.exit(1)
}

const root = process.cwd()
const dataDir = process.env.GAMA_DATA_DIR || path.join(root, 'data')
const uploads = path.join(dataDir, 'uploads')
const WIDTHS = [480, 960, 1600]

const DEMO = [
  {
    file: 'trio-gx.jpg',
    title: '⚡ Moltres, Zapdos & Articuno GX #44/68 · Hidden Fates',
    description: '🇪🇸 Español · NM\nEn toploader.',
    price_clp: 38990, // EJEMPLO
  },
  {
    file: 'charizard-ex.jpg',
    title: '🔥 Charizard ex #199 · Scarlet & Violet 151',
    description: '🇪🇸 Español · NM\nIlustración especial. En toploader.',
    price_clp: 74990, // EJEMPLO
  },
  {
    file: 'charizard-gx.jpg',
    title: '🔥 Charizard GX 9/68 · Hidden Fates',
    description: '🇪🇸 Español · NM\nEn toploader.',
    price_clp: 29990, // EJEMPLO
  },
]

const cards = []
const base = Date.now() - DEMO.length * 60_000
for (const [i, d] of DEMO.entries()) {
  const id = randomUUID()
  const version = (base + i).toString(36)
  const src = await fs.readFile(path.join(root, 'catalogo', 'fotos', d.file))
  await fs.mkdir(path.join(uploads, id), { recursive: true })
  for (const w of WIDTHS) {
    const out = await sharp(src).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer()
    await fs.writeFile(path.join(uploads, id, `${version}-${w}.webp`), out)
  }
  const at = new Date(base + i * 60_000).toISOString()
  cards.push({
    id,
    title: d.title,
    description: d.description,
    price_clp: d.price_clp,
    image_url: `/api/img/${id}/${version}-1600.webp`,
    created_at: at,
    updated_at: at,
  })
}

await fs.mkdir(dataDir, { recursive: true })
const file = path.join(dataDir, 'cards.json')
let existing = []
try {
  existing = JSON.parse(await fs.readFile(file, 'utf8'))
} catch {}
await fs.writeFile(file, JSON.stringify([...existing, ...cards], null, 2))
console.log(`Listo: ${cards.length} cartas de demostración en ${file} (precios de ejemplo).`)
