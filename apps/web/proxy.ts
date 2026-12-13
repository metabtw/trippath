import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { authConfig, sessionCookie } from './lib/auth-config'

export async function proxy(request: NextRequest) {
  const config = authConfig()
  let response = NextResponse.next({ request })
  if (!config || !request.cookies.getAll().some(cookie =>
    cookie.name === sessionCookie || cookie.name.startsWith(sessionCookie + '.')
  )) return response

  const auth = createServerClient(config.url, config.key, {
    cookieOptions: config.cookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values, headers) {
        for (const { name, value } of values) request.cookies.set(name, value)
        response = NextResponse.next({ request })
        for (const { name, value, options } of values) response.cookies.set(name, value, options)
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value)
      },
    },
  })
  await auth.auth.getClaims().catch(() => null)
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:jpg|png|webp|woff2)$).*)'],
}
