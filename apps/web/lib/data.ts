import { ApiError, apiRequest, listTrips, readTrip } from '@trippath/api-client'
import type { DestinationDetail, Profile, PublicProfile, TripSummary } from '@trippath/types'
import { notFound, redirect } from 'next/navigation'
import { cache } from 'react'
import { language } from './locale'
import { apiUrl } from './site'

export function authenticated<T>(token: string, path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers)
  headers.set('Authorization', 'Bearer ' + token)
  return apiRequest<T>(apiUrl(), path, { ...options, headers, cache: 'no-store' })
}

export async function loadTrips(params: Parameters<typeof listTrips>[1] = {}) {
  try {
    return { ...(await listTrips(apiUrl(), { locale: await language(), ...params })), unavailable: false }
  } catch (error) {
    if (error instanceof ApiError && error.status === 400) {
      return { items: [] as TripSummary[], nextCursor: null, unavailable: false }
    }
    return { items: [] as TripSummary[], nextCursor: null, unavailable: true }
  }
}

async function publicOrNotFound<T>(request: Promise<T>): Promise<T> {
  try {
    return await request
  } catch (error) {
    if (error instanceof ApiError && [400, 404].includes(error.status)) notFound()
    throw error
  }
}

export const publicTrip = cache(async (slug: string) =>
  publicOrNotFound(readTrip(apiUrl(), slug, undefined, await language())),
)

export const publicProfile = cache((username: string) => publicOrNotFound(apiRequest<PublicProfile>(apiUrl(),
  '/profiles/by-username/' + encodeURIComponent(username), { cache: 'no-store' },
)))

export const destination = cache((country: string, city?: string) => {
  const suffix = city ? '/' + encodeURIComponent(city) : ''
  return publicOrNotFound(apiRequest<DestinationDetail>(apiUrl(), '/destinations/' + encodeURIComponent(country) + suffix,
    { cache: 'no-store' },
  ))
})

export async function ownProfile(token: string): Promise<Profile | null> {
  try {
    return await authenticated<Profile>(token, '/profiles/me')
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    if (error instanceof ApiError && error.status === 401) redirect('/auth/sign-in')
    throw error
  }
}

export function profileRequired(profile: Profile | null) {
  if (!profile) redirect('/account/profile')
  return profile
}
