'use server'

import { redirect } from 'next/navigation'
import { ApiError } from '@trippath/api-client'
import { profileSchema } from '@trippath/validation'
import { requireAccess } from '../../../lib/auth'
import { authenticated } from '../../../lib/data'

export type ProfileState = { code: 'idle' | 'invalid' | 'taken' | 'error' }

export async function saveProfile(_prior: ProfileState, form: FormData): Promise<ProfileState> {
  const token = await requireAccess('/account/profile')
  const profile = profileSchema.safeParse({
    username: form.get('username'), displayName: form.get('displayName'), visibility: form.get('visibility'),
  })
  if (!profile.success) return { code: 'invalid' }
  try {
    await authenticated(token, '/profiles/me', { method: 'PUT', body: JSON.stringify(profile.data) })
  } catch (error) {
    return { code: error instanceof ApiError && error.status === 409 ? 'taken' : 'error' }
  }
  redirect('/my-trips')
}
