/* Capturas de la tienda y el panel a 375, 768, 1280 y 1920 px.
 * Uso: E2E_BASE=http://localhost:3000 E2E_PASSWORD=... [SHOTS_DIR=screenshots] [DPR=1] node tests/e2e/screens.cjs */
const { chromium } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')

const BASE = process.env.E2E_BASE || 'http://localhost:3000'
const USER = process.env.E2E_USER || 'gama'
const PASSWORD = process.env.E2E_PASSWORD
const OUT = path.resolve(process.env.SHOTS_DIR || 'screenshots')
const DPR = Number(process.env.DPR || 1)
const WIDTHS = [375, 768, 1280, 1920]

fs.mkdirSync(OUT, { recursive: true })

async function settle(page) {
  await page.waitForLoadState('networkidle')
  // Fuerza la carga de imágenes lazy para la captura de página completa.
  await page.evaluate(async () => {
    document.querySelectorAll('img[loading="lazy"]').forEach((img) => (img.loading = 'eager'))
    await Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => (i.onload = i.onerror = r)))))
  })
  await page.waitForTimeout(700)
}

;(async () => {
  const browser = await chromium.launch()
  const problems = []
  for (const w of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 812 : 900 }, deviceScaleFactor: DPR })
    const page = await ctx.newPage()
    page.on('pageerror', (e) => problems.push(`${w}px: ${e.message}`))
    page.on('console', (m) => m.type() === 'error' && problems.push(`${w}px console: ${m.text()}`))

    await page.goto(`${BASE}/`)
    await settle(page)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    if (overflow) problems.push(`${w}px: desborde horizontal en /`)
    await page.screenshot({ path: `${OUT}/tienda-${w}.png`, fullPage: true })

    const firstHref = await page.locator('article.tile h3 a').first().getAttribute('href').catch(() => null)
    if (firstHref) {
      await page.goto(`${BASE}${firstHref}`)
      await settle(page)
      await page.screenshot({ path: `${OUT}/detalle-${w}.png`, fullPage: true })
    }

    await page.goto(`${BASE}/gamaadmin/login`)
    await settle(page)
    await page.screenshot({ path: `${OUT}/login-${w}.png`, fullPage: true })

    if (PASSWORD) {
      await page.fill('#user', USER)
      await page.fill('#password', PASSWORD)
      await page.click('button[type=submit]')
      await page.waitForURL(`${BASE}/gamaadmin`)
      await settle(page)
      await page.screenshot({ path: `${OUT}/panel-${w}.png`, fullPage: true })

      await page.goto(`${BASE}/gamaadmin/nueva`)
      await page.setInputFiles('input[type=file]', path.join(__dirname, '../../catalogo/fotos/charizard-ex.jpg'))
      await page.fill('input[placeholder^="🔥"]', '🔥 Charizard ex #199 · Scarlet & Violet 151')
      await page.fill('textarea', '🇪🇸 Español · NM\nIlustración especial.')
      await page.fill('input[inputmode=numeric]', '74990')
      await settle(page)
      await page.screenshot({ path: `${OUT}/nueva-${w}.png`, fullPage: true })
    }
    await ctx.close()
  }
  await browser.close()
  console.log(`Capturas en ${OUT}`)
  if (problems.length) {
    console.log('Problemas:\n' + problems.join('\n'))
    process.exitCode = 1
  }
})()
