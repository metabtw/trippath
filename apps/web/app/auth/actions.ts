'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { authClient } from '../../lib/auth'
import { authConfig, sessionCookie } from '../../lib/auth-config'
import { safePath, siteUrl } from '../../lib/site'

export type AuthState = { code: 'idle' | 'invalid' | 'unavailable' | 'credentials' | 'check_email' | 'expired' }
const recoveryCookie = 'trippath-password-recovery'

function readEmail(form: FormData) {
  const candidate = form.get('email')
  const value = typeof candidate === 'string' ? candidate.trim() : ''
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254 ? value : null
}

function readPassword(form: FormData, minimum: number) {
  const value = form.get('password')
  return typeof value === 'string' && value.length >= minimum && value.length <= 128 ? value : null
}

export async function signIn(_prior: AuthState, form: FormData): Promise<AuthState> {
  const email = readEmail(form)
  const password = readPassword(form, 1)
  if (!email || !password) return { code: 'invalid' }
  const client = await authClient()
  if (!client) return { code: 'unavailable' }
  const { error } = await client.auth.signInWithPassword({ email, password })
  if (error) return { code: error.code === 'email_not_confirmed' ? 'check_email' : 'credentials' }
  redirect(safePath(form.get('next')))
}

export async function signUp(_prior: AuthState, form: FormData): Promise<AuthState> {
  const email = readEmail(form)
  const password = readPassword(form, 8)
  if (!email || !password) return { code: 'invalid' }
  const client = await authClient()
  if (!client) return { code: 'unavailable' }
  const { error } = await client.auth.signUp({ email, password })
  if (error && error.code !== 'user_already_exists') {
    return { code: error.code === 'weak_password' ? 'invalid' : 'unavailable' }
  }
  return { code: 'check_email' }
}

export async function requestReset(_prior: AuthState, form: FormData): Promise<AuthState> {
  const email = readEmail(form)
  if (!email) return { code: 'invalid' }
  const client = await authClient()
  if (!client) return { code: 'unavailable' }
  const { error } = await client.auth.resetPasswordForEmail(email)
  if (error && error.status && error.status >= 500) return { code: 'unavailable' }
  return { code: 'check_email' }
}

export async function confirmEmail(_prior: AuthState, form: FormData): Promise<AuthState> {
  const hash = form.get('token_hash')
  const type = form.get('type')
  if (typeof hash !== 'string' || !/^[a-zA-Z0-9_-]{16,160}$/.test(hash) || (type !== 'email' && type !== 'recovery')) {
    return { code: 'expired' }
  }
  const client = await authClient()
  if (!client) return { code: 'unavailable' }
  const { data, error } = await client.auth.verifyOtp({ token_hash: hash, type })
  if (error || !data.user || !data.session) return { code: 'expired' }
  if (type === 'recovery') {
    const jar = await cookies()
    jar.set(recoveryCookie, data.user.id, {
      path: '/', maxAge: 600, sameSite: 'lax', httpOnly: true, secure: siteUrl().protocol === 'https:',
    })
    redirect('/auth/reset')
  }
  redirect('/account/profile')
}

export async function updatePassword(_prior: AuthState, form: FormData): Promise<AuthState> {
  const password = readPassword(form, 8)
  if (!password) return { code: 'invalid' }
  const client = await authClient()
  const jar = await cookies()
  if (!client) return { code: 'unavailable' }
  const recovery = jar.get(recoveryCookie)?.value
  if (!recovery) return { code: 'expired' }
  const { data: user } = await client.auth.getUser()
  if (user.user?.id !== recovery) return { code: 'expired' }
  const { error } = await client.auth.updateUser({ password })
  if (error) return { code: error.code === 'weak_password' || error.code === 'same_password' ? 'invalid' : 'unavailable' }
  jar.delete(recoveryCookie)
  redirect('/my-trips')
}

export async function signOut() {
  const client = await authClient()
  await client?.auth.signOut({ scope: 'local' })
  const jar = await cookies()
  for (const cookie of jar.getAll()) {
    if (cookie.name === sessionCookie || cookie.name.startsWith(sessionCookie + '.')) {
      jar.set(cookie.name, '', { ...authConfig()?.cookieOptions, maxAge: 0 })
    }
  }
  jar.delete(recoveryCookie)
  redirect('/')
}
