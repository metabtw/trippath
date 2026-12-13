'use server'

import { redirect } from 'next/navigation'
import { ApiError } from '@trippath/api-client'
import { draftSchema } from '@trippath/validation'
import { accessToken, requireAccess } from '../../lib/auth'
import { authenticated } from '../../lib/data'

export type WriteError = 'conflict' | 'invalid' | 'unavailable' | 'session'
type Result<T> = { ok: true; data: T } | { ok: false; reason: WriteError }

function failure(error: unknown): { ok: false; reason: WriteError } {
  if (error instanceof ApiError) {
    if (error.status === 409) return { ok: false, reason: 'conflict' }
    if (error.status === 400) return { ok: false, reason: 'invalid' }
    if (error.status === 401) return { ok: false, reason: 'session' }
  }
  return { ok: false, reason: 'unavailable' }
}

export async function createTrip() {
  const token = await requireAccess('/my-trips')
  let trip: { id: string }
  try {
    trip = await authenticated(token, '/me/trips', { method: 'POST' })
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) redirect('/account/profile')
    throw error
  }
  redirect('/my-trips/' + trip.id)
}

export async function persistDraft(id: string, candidate: unknown): Promise<Result<{ version: number }>> {
  const token = await accessToken()
  if (!token) return { ok: false, reason: 'session' }
  const input = draftSchema.safeParse(candidate)
  if (!input.success) return { ok: false, reason: 'invalid' }
  try {
    const data = await authenticated<{ version: number }>(token, '/me/trips/' + encodeURIComponent(id), {
      method: 'PUT', body: JSON.stringify(input.data),
    })
    return { ok: true, data }
  } catch (error) {
    return failure(error)
  }
}

export async function publishTrip(id: string, version: number): Promise<Result<{ slug: string }>> {
  const token = await accessToken()
  if (!token) return { ok: false, reason: 'session' }
  try {
    const data = await authenticated<{ slug: string }>(token, '/me/trips/' + encodeURIComponent(id) + '/publish', {
      method: 'POST', body: JSON.stringify({ version }),
    })
    return { ok: true, data }
  } catch (error) {
    return failure(error)
  }
}

export async function unpublishTrip(id: string) {
  const token = await requireAccess('/my-trips/' + encodeURIComponent(id))
  await authenticated(token, '/me/trips/' + encodeURIComponent(id) + '/unpublish', { method: 'POST' })
  redirect('/my-trips/' + encodeURIComponent(id))
}

export async function deleteTrip(id: string) {
  const token = await requireAccess('/my-trips/' + encodeURIComponent(id))
  await authenticated(token, '/me/trips/' + encodeURIComponent(id), { method: 'DELETE' })
  redirect('/my-trips')
}
