/**
 * Prefijo del sitio. Vacío en Vercel; "/Proyectitos" en GitHub Pages.
 * next/link lo agrega solo; los <img> y los <a> comunes lo necesitan a mano.
 */
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/+$/, '')

export function asset(path: string): string {
  return `${BASE_PATH}${path}`
}
