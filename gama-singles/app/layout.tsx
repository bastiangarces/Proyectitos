import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './globals.css'

const poppins = localFont({
  src: [
    { path: './fonts/poppins-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/poppins-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/poppins-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/poppins-latin-700-normal.woff2', weight: '700', style: 'normal' },
    { path: './fonts/poppins-latin-800-normal.woff2', weight: '800', style: 'normal' },
  ],
  variable: '--font-poppins',
  display: 'swap',
})

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '')

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Gama Singles · Cartas Pokémon TCG sueltas en Chile',
    template: '%s · Gama Singles',
  },
  description:
    'Singles Pokémon TCG en inglés y español, en estado NM. Desde Santiago, con envíos a todo Chile. Escríbenos por WhatsApp para comprar.',
  applicationName: 'Gama Singles',
  openGraph: {
    type: 'website',
    locale: 'es_CL',
    siteName: 'Gama Singles',
    images: [{ url: '/brand/gama-avatar.png', width: 702, height: 702, alt: 'Logo de Gama Singles' }],
  },
}

export const viewport: Viewport = {
  themeColor: '#f4f3ee',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL" className={poppins.variable}>
      <body>{children}</body>
    </html>
  )
}
