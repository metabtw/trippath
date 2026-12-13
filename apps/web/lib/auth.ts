import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { authConfig, sessionCookie } from './auth-config'

export async function authClient() {
  const config = authConfig()
  if (!config) return null
  const jar = await cookies()
  return createServerClient(config.url, config.key, {
    cookieOptions: config.cookieOptions,
    cookies: {
      getAll: () => jar.getAll(),
      setAll: values => {
        try {
          for (const { name, value, options } of values) jar.set(name, value, options)
        } catch {
          // Server Components are read-only. The proxy renews their session cookies.
        }
      },
    },
  })
}

export const accessToken = cache(async () => {
  const jar = await cookies()
  if (!jar.getAll().some(cookie => cookie.name === sessionCookie || cookie.name.startsWith(sessionCookie + '.'))) return null
  const auth = await authClient()
  // Only forwarded as a bearer credential. The API validates it before returning private data or accepting a change.
  return (await auth?.auth.getSession())?.data.session?.access_token ?? null
})

export async function requireAccess(path: string) {
  const bearer = await accessToken()
  if (!bearer) redirect('/auth/sign-in?next=' + encodeURIComponent(path))
  return bearer
}
