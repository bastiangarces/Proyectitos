/* Flujo completo contra un servidor corriendo (next dev o next start).
 * Uso: E2E_BASE=http://localhost:3000 E2E_USER=gama E2E_PASSWORD=... node tests/e2e/flow.cjs
 * Usa el Playwright instalado en el sistema (require('playwright')). */
const { chromium } = require('playwright')
const path = require('node:path')
const assert = require('node:assert/strict')

const BASE = process.env.E2E_BASE || 'http://localhost:3000'
const USER = process.env.E2E_USER || 'gama'
const PASSWORD = process.env.E2E_PASSWORD
if (!PASSWORD) {
  console.error('Falta E2E_PASSWORD (la contraseña de prueba de tu .env.local).')
  process.exit(1)
}

const TITLE = `🔥 Charizard GX 9/68 · "Hidden Fates" & test ${Date.now().toString(36)}`
const steps = []
const ok = (msg) => {
  steps.push(msg)
  console.log('✓', msg)
}

;(async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const page = await ctx.newPage()
  const pageErrors = []
  page.on('pageerror', (e) => pageErrors.push(e.message))

  try {
    // 1. Sin sesión, el panel manda al login
    await page.goto(`${BASE}/gamaadmin`)
    assert.equal(new URL(page.url()).pathname, '/gamaadmin/login')
    ok('sin sesión /gamaadmin redirige a /gamaadmin/login')

    const robots = await page.locator('meta[name="robots"]').getAttribute('content')
    assert.match(robots, /noindex/)
    ok('login lleva meta robots noindex')

    // 2. API de escritura sin sesión → 401
    const anon = await page.request.post(`${BASE}/api/admin/cards`, {
      headers: { origin: BASE },
      multipart: { title: 'x', price: '1000' },
    })
    assert.equal(anon.status(), 401)
    ok('POST /api/admin/cards sin sesión responde 401')

    // 3. Login incorrecto
    await page.fill('#user', USER)
    await page.fill('#password', 'contraseña-incorrecta')
    await page.click('button[type=submit]')
    await page.getByRole('alert').filter({ hasText: 'Usuario o contraseña incorrectos' }).waitFor()
    ok('login incorrecto muestra «Usuario o contraseña incorrectos»')

    // 4. Login correcto
    await page.fill('#password', PASSWORD)
    await page.click('button[type=submit]')
    await page.waitForURL(`${BASE}/gamaadmin`)
    const cookies = await ctx.cookies()
    const session = cookies.find((c) => c.name === 'gama_session')
    assert.ok(session && session.httpOnly && session.sameSite === 'Lax')
    ok('login correcto entra al panel con cookie httpOnly SameSite=Lax')

    // 5. Publicar carta
    await page.getByRole('link', { name: 'Nueva carta' }).click()
    await page.waitForURL(`${BASE}/gamaadmin/nueva`)
    await page.click('button[type=submit]')
    await page.getByText('Sube una foto de la carta.').waitFor()
    await page.getByText('Escribe el título de la carta.').waitFor()
    ok('formulario vacío muestra errores por campo')

    await page.setInputFiles('input[type=file]', path.join(__dirname, '../../catalogo/fotos/charizard-gx.jpg'))
    await page.fill('input[placeholder^="🔥"]', TITLE)
    await page.fill('textarea', '🇪🇸 Español · NM\nPrueba e2e.')
    await page.fill('input[inputmode=numeric]', '45990')
    assert.equal(await page.inputValue('input[inputmode=numeric]'), '45.990')
    ok('el precio se formatea mientras se escribe (45.990)')
    const bubble = await page.locator('.preview-bubble').innerText()
    assert.equal(bubble, `Hola Gama Singles! Me interesa la carta "${TITLE}" a $45.990. ¿Sigue disponible?`)
    ok('vista previa muestra el mensaje exacto de WhatsApp')

    await page.click('button[type=submit]')
    await page.getByText('Carta publicada.').waitFor({ timeout: 30000 })
    ok('«Publicar carta» muestra confirmación')
    const href = await page.getByRole('link', { name: 'Ver en la tienda' }).getAttribute('href')
    const cardId = href.split('/').pop()

    // 6. Aparece en la tienda con su botón de WhatsApp correcto
    await page.goto(`${BASE}/`)
    const tile = page.locator('article.tile', { hasText: TITLE })
    await tile.waitFor()
    const wa = await tile.locator('a[href^="https://wa.me/"]').getAttribute('href')
    const prefix = 'https://wa.me/56981273047?text='
    assert.ok(wa.startsWith(prefix))
    assert.equal(
      decodeURIComponent(wa.slice(prefix.length)),
      `Hola Gama Singles! Me interesa la carta "${TITLE}" a $45.990. ¿Sigue disponible?`,
    )
    ok('la carta aparece en / con enlace de WhatsApp correcto')

    const fab = page.getByRole('link', { name: 'Escribir a Gama Singles por WhatsApp' })
    assert.equal(
      await fab.getAttribute('href'),
      'https://wa.me/56981273047?text=Hola%20Gama%20Singles!%20Quiero%20consultar%20por%20cartas',
    )
    await page.waitForTimeout(900) // termina la animación de entrada
    const box = await fab.boundingBox()
    assert.ok(box.width >= 48 && box.height >= 48)
    ok('botón flotante global presente, ≥48px y con el enlace exacto')

    // búsqueda sin tildes
    await page.fill('input[type=search]', 'charizard hidden')
    await tile.waitFor()
    await page.fill('input[type=search]', 'zzzz-no-existe')
    await page.getByText('No encontramos «zzzz-no-existe».').waitFor()
    ok('búsqueda filtra y muestra estado sin resultados')

    // detalle
    await page.goto(`${BASE}/carta/${cardId}`)
    await page.getByRole('heading', { level: 1, name: TITLE }).waitFor()
    ok('detalle /carta/[id] muestra la carta')

    // 7. Editar el precio
    await page.goto(`${BASE}/gamaadmin/${cardId}/editar`)
    await page.fill('input[inputmode=numeric]', '39990')
    await page.click('button[type=submit]')
    await page.getByText('Cambios guardados.').waitFor({ timeout: 30000 })
    await page.goto(`${BASE}/carta/${cardId}`)
    await page.locator('.detail-price', { hasText: '$39.990' }).waitFor()
    ok('editar precio se refleja en la tienda ($39.990)')

    // El panel no muestra el botón flotante
    await page.goto(`${BASE}/gamaadmin`)
    assert.equal(await page.locator('.fab').count(), 0)
    ok('el panel no tiene botón flotante')

    // 8. Eliminar con confirmación
    const row = page.locator('.card-row', { hasText: TITLE })
    await row.getByRole('button', { name: /Eliminar/ }).click()
    const dialog = page.locator('dialog.confirm')
    await dialog.waitFor({ state: 'visible' })
    await dialog.getByRole('button', { name: 'Cancelar' }).click()
    await dialog.waitFor({ state: 'hidden' })
    assert.equal(await row.count(), 1)
    ok('cancelar en la confirmación no elimina')
    await row.getByRole('button', { name: /Eliminar/ }).click()
    await dialog.getByRole('button', { name: 'Eliminar carta' }).click()
    await row.waitFor({ state: 'detached', timeout: 15000 })
    const gone = await page.request.get(`${BASE}/carta/${cardId}`)
    assert.equal(gone.status(), 404)
    ok('eliminar con confirmación borra la carta (detalle → 404)')

    // 9. Cerrar sesión
    await page.getByRole('button', { name: 'Cerrar sesión' }).click()
    await page.waitForURL(`${BASE}/gamaadmin/login`)
    const after = await page.request.delete(`${BASE}/api/admin/cards/${cardId}`, { headers: { origin: BASE } })
    assert.equal(after.status(), 401)
    ok('cerrar sesión: la API vuelve a responder 401')

    assert.deepEqual(pageErrors, [], 'errores de JavaScript en la página')
    console.log(`\n${steps.length} pasos OK`)
  } catch (e) {
    console.error('\n✗ Falló:', e.message)
    await page.screenshot({ path: 'e2e-failure.png', fullPage: true }).catch(() => {})
    process.exitCode = 1
  } finally {
    await browser.close()
  }
})()
