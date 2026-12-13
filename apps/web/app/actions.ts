'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { safePath } from '../lib/site'

export async function setLanguage(form: FormData) {
  const locale = form.get('locale') === 'tr' ? 'tr' : 'en'
  const jar = await cookies()
  jar.set('trippath-language', locale, {
    path: '/', sameSite: 'lax', httpOnly: true, maxAge: 60 * 60 * 24 * 365,
    secure: process.env.TRIPPATH_SITE_URL?.startsWith('https:') ?? false,
  })
  redirect(safePath(form.get('next'), '/'))
}
