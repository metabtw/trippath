import type { CursorPage, Experience, PublicTrip, RouteLocale, TripSummary } from '@trippath/types'

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message)
  }
}

export async function apiRequest<T>(base: string, path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  if (options.body) headers.set('Content-Type', 'application/json')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  const cancel = () => controller.abort()
  if (options.signal?.aborted) cancel()
  else options.signal?.addEventListener('abort', cancel, { once: true })
  try {
    const response = await fetch(base.replace(/\/$/, '') + path, { ...options, headers, signal: controller.signal })
    if (!response.ok) {
      const body = await response.json().catch(() => null)
      throw new ApiError(response.status, typeof body?.message === 'string' ? body.message : 'Request failed')
    }
    return await response.json() as T
  } finally {
    clearTimeout(timer)
    options.signal?.removeEventListener('abort', cancel)
  }
}

export function listTrips(base: string, params: { locale?: RouteLocale; q?: string; experience?: Experience; cursor?: string; limit?: string; country?: string; city?: string; author?: string } = {}, signal?: AbortSignal) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) if (value) query.set(key, value)
  return apiRequest<CursorPage<TripSummary>>(base, '/trips?' + query.toString(), { signal, cache: 'no-store' })
}

export function readTrip(base: string, slug: string, signal?: AbortSignal, locale: RouteLocale = 'en') {
  return apiRequest<PublicTrip>(base, '/trips/' + encodeURIComponent(slug) + '?locale=' + locale, { signal, cache: 'no-store' })
}
