import { NextResponse, type NextRequest } from 'next/server'

const SESSION_COOKIE = 'gama_session'

/**
 * Chequeo optimista del panel: sin cookie, al login. La verificación real
 * (firma y vencimiento) la hacen las páginas y la API en el servidor.
 * Además marca todo /gamaadmin y /api/admin como no indexable.
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl
  const isLogin = pathname === '/gamaadmin/login'
  const isPanelPage = pathname === '/gamaadmin' || pathname.startsWith('/gamaadmin/')

  let res: NextResponse
  if (isPanelPage && !isLogin && !req.cookies.get(SESSION_COOKIE)?.value) {
    res = NextResponse.redirect(new URL('/gamaadmin/login', req.url))
  } else {
    res = NextResponse.next()
  }
  res.headers.set('X-Robots-Tag', 'noindex, nofollow')
  res.headers.set('Cache-Control', 'no-store')
  return res
}

export const config = {
  matcher: ['/gamaadmin', '/gamaadmin/:path*', '/api/admin/:path*'],
}
