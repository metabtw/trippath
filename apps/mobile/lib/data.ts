import { ApiError, apiRequest } from '@trippath/api-client'
import type { Profile } from '@trippath/types'
import { apiUrl } from './environment'
import { auth } from './auth'

export async function member<T>(path: string, options: RequestInit = {}) {
  const session = (await auth?.auth.getSession())?.data.session
  if (!session) throw new ApiError(401, 'Sign in to continue')
  const headers = new Headers(options.headers)
  headers.set('Authorization', 'Bearer ' + session.access_token)
  return apiRequest<T>(apiUrl, path, { ...options, headers })
}

export async function profile() {
  try {
    return await member<Profile>('/profiles/me')
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

export function connectionFailed(error: unknown) {
  return Boolean(error) && (!(error instanceof ApiError) || error.status >= 500 || error.status === 429)
}
