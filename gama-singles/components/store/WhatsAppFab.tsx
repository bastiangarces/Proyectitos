import { GLOBAL_WHATSAPP_URL } from '@/lib/whatsapp'
import { WhatsAppIcon } from './WhatsAppIcon'

export function WhatsAppFab() {
  return (
    <a
      className="fab"
      href={GLOBAL_WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribir a Gama Singles por WhatsApp"
    >
      <WhatsAppIcon size={28} />
    </a>
  )
}
