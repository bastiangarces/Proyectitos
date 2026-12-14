export const MAX_PRICE_CLP = 99_999_999

function thousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/** 12990 → "$12.990" (punto de miles, sin decimales). */
export function formatCLP(n: number): string {
  const rounded = Math.round(n)
  return `${rounded < 0 ? '-' : ''}$${thousands(Math.abs(rounded).toString())}`
}

/**
 * Convierte lo que escribe o pega el dueño ("$12.990", "12,990", " 5 000 ")
 * a un entero en CLP. Devuelve null si no es un precio válido (> 0).
 */
export function parsePrice(input: string): number | null {
  const trimmed = String(input ?? '').trim()
  if (trimmed.startsWith('-')) return null
  const digits = trimmed.replace(/[\s$.,]/g, '')
  if (!/^\d+$/.test(digits)) return null
  const n = Number(digits)
  if (!Number.isSafeInteger(n) || n <= 0 || n > MAX_PRICE_CLP) return null
  return n
}

/** Formato en vivo para el input de precio: deja solo dígitos y pone puntos. */
export function formatPriceInput(input: string): string {
  const digits = input.replace(/\D/g, '').replace(/^0+/, '').slice(0, 8)
  return thousands(digits)
}
