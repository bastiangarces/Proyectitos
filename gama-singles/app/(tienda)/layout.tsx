import { SiteFooter, SiteHeader } from '@/components/store/Sections'
import { WhatsAppFab } from '@/components/store/WhatsAppFab'
import './store.css'

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      <SiteHeader />
      <main id="contenido">{children}</main>
      <SiteFooter />
      <aside aria-label="Contacto por WhatsApp">
        <WhatsAppFab />
      </aside>
    </>
  )
}
