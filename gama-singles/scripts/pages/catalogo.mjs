// Lee catalogo/cartas.json (lo edita el dueño a mano o desde GitHub) y lo
// convierte en cartas para el build estático de GitHub Pages.
// Los errores van en español y dicen qué carta revisar.

const TITLE_MAX = 120
const DESCRIPTION_MAX = 1000
const PRICE_MAX = 99_999_999

const chars = (s) => [...s].length

function slug(file) {
  return file
    .replace(/\.[^.]+$/, '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

function parsePrecio(v) {
  if (typeof v === 'number') return Number.isInteger(v) && v > 0 && v <= PRICE_MAX ? v : null
  if (typeof v === 'string' && /^\s*\$?\s*[\d.]+\s*$/.test(v)) {
    const n = Number(v.replace(/[^\d]/g, ''))
    return n > 0 && n <= PRICE_MAX ? n : null
  }
  return null
}

/**
 * @param {string} raw contenido de catalogo/cartas.json
 * @param {Set<string>} fotos nombres de archivo que hay en catalogo/fotos
 * @param {number} [ahora]
 */
export function parseCatalogo(raw, fotos, ahora = Date.now()) {
  let lista
  try {
    lista = JSON.parse(raw)
  } catch (e) {
    return { cartas: [], errores: [`catalogo/cartas.json no es válido: ${e.message}. Revisa comas y comillas.`] }
  }
  if (!Array.isArray(lista)) {
    return { cartas: [], errores: ['catalogo/cartas.json no es válido: tiene que ser una lista entre [ y ].'] }
  }

  const cartas = []
  const errores = []
  const usadas = new Set()
  lista.forEach((e, i) => {
    const n = `Carta ${i + 1}`
    if (!e || typeof e !== 'object') return errores.push(`${n}: no tiene el formato { "foto": ..., "titulo": ..., "precio": ... }.`)
    const foto = typeof e.foto === 'string' ? e.foto.trim() : ''
    const titulo = typeof e.titulo === 'string' ? e.titulo.trim() : ''
    const descripcion = typeof e.descripcion === 'string' ? e.descripcion.trim() : ''
    const precio = parsePrecio(e.precio)

    if (!fotos.has(foto)) return errores.push(`${n}: no encuentro la foto "${foto}" en catalogo/fotos.`)
    if (usadas.has(foto)) return errores.push(`${n}: la foto "${foto}" ya la usa otra carta.`)
    usadas.add(foto)
    if (e.publicar === false) return // borrador: se revisa cuando se publique
    if (!titulo) return errores.push(`${n}: falta el título.`)
    if (chars(titulo) > TITLE_MAX) return errores.push(`${n}: el título puede tener hasta ${TITLE_MAX} caracteres.`)
    if (chars(descripcion) > DESCRIPTION_MAX) return errores.push(`${n}: la descripción puede tener hasta ${DESCRIPTION_MAX} caracteres.`)
    if (precio === null) return errores.push(`${n}: el precio tiene que ser un número mayor que 0, por ejemplo 29990.`)

    // La primera de la lista es la más nueva: un minuto menos por cada posición.
    const at = new Date(ahora - i * 60_000).toISOString()
    cartas.push({ id: `c-${slug(foto)}`, foto, title: titulo, description: descripcion, price_clp: precio, created_at: at, updated_at: at })
  })
  return { cartas, errores }
}
