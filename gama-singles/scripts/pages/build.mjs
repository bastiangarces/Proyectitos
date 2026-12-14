#!/usr/bin/env node
// Arma la tienda estática para GitHub Pages en out-pages/ (sin panel ni servidor).
//
// 1. Lee catalogo/cartas.json y revisa que todo esté bien (errores en español).
// 2. Copia el proyecto a .pages-build/ y le quita lo que necesita servidor:
//    el panel /gamaadmin, la API y proxy.ts. El proyecto original no se toca.
// 3. Procesa las fotos de catalogo/fotos a WebP de 480, 960 y 1600 px.
// 4. Corre `next build` con output: 'export' y deja el resultado en out-pages/.
//
// Uso: npm run build:pages
// En GitHub Actions, PAGES_BASE_PATH y PAGES_SITE_URL vienen de configure-pages.
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { parseCatalogo } from './catalogo.mjs'

const root = path.resolve(import.meta.dirname, '../..')
const work = path.join(root, '.pages-build')
const outDir = path.join(root, 'out-pages')
const basePath = (process.env.PAGES_BASE_PATH ?? '/Proyectitos').replace(/\/+$/, '')
const siteUrl = (process.env.PAGES_SITE_URL || `http://localhost:3000${basePath}`).replace(/\/+$/, '')
const WIDTHS = [480, 960, 1600]

const fail = (msg) => {
  console.error(`\n✗ ${msg}\n`)
  process.exit(1)
}

// ---------- 1. Catálogo ----------
const fotosDir = path.join(root, 'catalogo', 'fotos')
const fotos = new Set(fs.existsSync(fotosDir) ? fs.readdirSync(fotosDir) : [])
const raw = fs.readFileSync(path.join(root, 'catalogo', 'cartas.json'), 'utf8')
const { cartas, errores } = parseCatalogo(raw, fotos)
if (errores.length) fail(`Hay que corregir catalogo/cartas.json:\n  - ${errores.join('\n  - ')}`)
console.log(`Catálogo: ${cartas.length} cartas publicadas.`)

// ---------- 2. Copia sin servidor ----------
const SKIP = new Set(['node_modules', '.next', '.pages-build', 'out-pages', 'out', 'data', 'screenshots', 'test-results', 'tests', 'catalogo', '.git'])
fs.rmSync(work, { recursive: true, force: true })
fs.mkdirSync(work)
for (const entry of fs.readdirSync(root)) {
  if (SKIP.has(entry) || entry.startsWith('.env') || entry.endsWith('.tsbuildinfo')) continue
  fs.cpSync(path.join(root, entry), path.join(work, entry), { recursive: true })
}
for (const p of ['app/api', 'app/gamaadmin', 'proxy.ts', 'package-lock.json']) {
  fs.rmSync(path.join(work, p), { recursive: true, force: true })
}

/** Cambia un texto exacto; si el código cambió y ya no está, el build falla en vez de publicar algo roto. */
function edit(file, from, to) {
  const p = path.join(work, file)
  const src = fs.readFileSync(p, 'utf8')
  if (!src.includes(from)) fail(`build:pages no encontró en ${file} el texto esperado:\n${from}`)
  fs.writeFileSync(p, src.replace(from, to))
}
const DYNAMIC = "export const dynamic = 'force-dynamic'\n"
edit('app/(tienda)/(inicio)/page.tsx', DYNAMIC, '')
// Sin servidor no hay ?q= al renderizar: el catálogo lo lee en el navegador.
edit('app/(tienda)/(inicio)/page.tsx', 'const sp = await searchParams', 'const sp: { q?: string; orden?: string } = {}')
edit('app/sitemap.ts', DYNAMIC, "export const dynamic = 'force-static'\n")
fs.appendFileSync(path.join(work, 'app/robots.ts'), "\nexport const dynamic = 'force-static'\n")
edit(
  'app/(tienda)/carta/[id]/page.tsx',
  DYNAMIC,
  `export const dynamicParams = false
export async function generateStaticParams() {
  const r = await (await import('@/lib/catalog')).loadCatalog()
  const ids = r.ok ? r.cards.map((c) => ({ id: c.id })) : []
  // Con el catálogo vacío se genera una ruta de relleno que muestra "no encontrada".
  return ids.length ? ids : [{ id: 'c-sin-cartas' }]
}
`,
)

// ---------- 3. Fotos ----------
const dataDir = path.join(work, 'data')
fs.mkdirSync(dataDir, { recursive: true })
const cards = []
for (const c of cartas) {
  let src = fs.readFileSync(path.join(fotosDir, c.foto))
  if (/\.(heic|heif)$/i.test(c.foto)) {
    const convert = (await import('heic-convert')).default
    src = Buffer.from(await convert({ buffer: src, format: 'JPEG', quality: 0.92 }))
  }
  const version = createHash('sha1').update(src).digest('hex').slice(0, 10)
  const dir = path.join(work, 'public', 'cartas', c.id)
  fs.mkdirSync(dir, { recursive: true })
  for (const w of WIDTHS) {
    const out = await sharp(src).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 82, effort: 4 }).toBuffer()
    fs.writeFileSync(path.join(dir, `${version}-${w}.webp`), out)
  }
  const { foto: _foto, ...card } = c
  cards.push({ ...card, image_url: `${basePath}/cartas/${c.id}/${version}-1600.webp` })
}
fs.writeFileSync(path.join(dataDir, 'cards.json'), JSON.stringify(cards, null, 2))

// ---------- 4. Build ----------
const env = {
  ...process.env,
  NODE_ENV: 'production',
  STATIC_EXPORT: '1',
  NEXT_PUBLIC_BASE_PATH: basePath,
  NEXT_PUBLIC_SITE_URL: siteUrl,
  DATA_BACKEND: 'local',
  GAMA_DATA_DIR: dataDir,
  NEXT_TELEMETRY_DISABLED: '1',
}
const nextBin = path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next')
const res = spawnSync(process.execPath, [nextBin, 'build'], { cwd: work, env, stdio: 'inherit' })
if (res.status !== 0) fail('next build falló (ver el detalle arriba).')

fs.rmSync(outDir, { recursive: true, force: true })
fs.renameSync(path.join(work, 'out'), outDir)
fs.writeFileSync(path.join(outDir, '.nojekyll'), '')
fs.rmSync(work, { recursive: true, force: true })
console.log(`\n✓ Sitio estático listo en out-pages/ (base ${basePath || '/'}, ${cards.length} cartas).`)
