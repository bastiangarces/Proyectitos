import type { Metadata } from 'next'
import './admin.css'

export const metadata: Metadata = {
  title: { default: 'Panel', template: '%s · Panel Gama Singles' },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
}

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className="admin">{children}</div>
}
