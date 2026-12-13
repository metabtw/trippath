'use server'

import { redirect } from 'next/navigation'
import { ApiError } from '@trippath/api-client'
import { requireAccess } from '../../../lib/auth'
import { authenticated } from '../../../lib/data'

export async function saveRoute(id: string, slug: string, nextSaved: boolean) {
  const path = '/trip/' + encodeURIComponent(slug)
  const token = await requireAccess(path)
  try {
    await authenticated(token, '/me/saved/' + encodeURIComponent(id), { method: nextSaved ? 'PUT' : 'DELETE' })
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect('/auth/sign-in?next=' + encodeURIComponent(path))
    if (error instanceof ApiError && error.status === 404) redirect('/account/profile')
    redirect(path + '?action=unavailable')
  }
  redirect(path)
}

export async function remixRoute(id: string, slug: string) {
  const path = '/trip/' + encodeURIComponent(slug)
  const token = await requireAccess(path)
  let trip: { id: string }
  try {
    trip = await authenticated(token, '/trips/' + encodeURIComponent(id) + '/remix', { method: 'POST' })
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect('/auth/sign-in?next=' + encodeURIComponent(path))
    if (error instanceof ApiError && error.status === 409) redirect('/account/profile')
    redirect(path + '?action=unavailable')
  }
  redirect('/my-trips/' + trip.id)
}
