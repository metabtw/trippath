export const sessionCookie = 'trippath-session'

export function authConfig() {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return null
  return {
    url,
    key,
    cookieOptions: {
      name: sessionCookie,
      path: '/',
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: process.env.TRIPPATH_SITE_URL?.startsWith('https:') ?? false,
    },
  }
}
