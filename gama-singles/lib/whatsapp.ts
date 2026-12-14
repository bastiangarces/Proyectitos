import { formatCLP } from './format'

export const WHATSAPP_NUMBER = '56981273047'
export const WHATSAPP_DISPLAY = '+56 9 8127 3047'

export const GLOBAL_WHATSAPP_URL =
  `https://wa.me/${WHATSAPP_NUMBER}?text=` +
  encodeURIComponent('Hola Gama Singles! Quiero consultar por cartas')

export function cardMessage(title: string, priceClp: number): string {
  return `Hola Gama Singles! Me interesa la carta "${title}" a ${formatCLP(priceClp)}. ¿Sigue disponible?`
}

export function buildCardLink(title: string, priceClp: number): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(cardMessage(title, priceClp))}`
}
