import type { NextConfig } from 'next'

// GitHub Pages: sitio estático, sin servidor (ver scripts/pages/build.mjs).
const staticExport = process.env.STATIC_EXPORT === '1'
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/+$/, '')

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
]

const nextConfig: NextConfig = staticExport
  ? {
      output: 'export',
      basePath: basePath || undefined,
      trailingSlash: true,
      poweredByHeader: false,
      serverExternalPackages: ['sharp', 'heic-convert'],
    }
  : {
      poweredByHeader: false,
      serverExternalPackages: ['sharp', 'heic-convert'],
      async headers() {
        return [{ source: '/:path*', headers: securityHeaders }]
      },
    }

export default nextConfig
