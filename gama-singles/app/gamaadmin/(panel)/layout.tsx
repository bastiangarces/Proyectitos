import Link from 'next/link'
import { requireAdmin } from '@/lib/auth/server-session'
import { LogoutButton } from '@/components/admin/LogoutButton'

export const dynamic = 'force-dynamic'

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin()
  return (
    <>
      <header className="admin-header">
        <div className="admin-wrap admin-header-inner">
          <Link href="/gamaadmin" className="admin-brand">
            <img src="/brand/gama-avatar.png" alt="" width={40} height={40} />
            <span>Panel</span>
          </Link>
          <nav className="admin-nav" aria-label="Panel">
            <Link href="/" target="_blank">
              Ver tienda
            </Link>
            <LogoutButton />
          </nav>
        </div>
      </header>
      <main className="admin-wrap admin-main" id="contenido">
        {children}
      </main>
    </>
  )
}
