'use client'

import { useActionState } from 'react'
import type { Locale } from '@trippath/localization'
import type { Profile } from '@trippath/types'
import { type ProfileState, saveProfile } from '../app/account/profile/actions'

export function ProfileForm({ profile, locale }: { profile: Profile | null; locale: Locale }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(saveProfile, { code: 'idle' })
  const copy = (en: string, tr: string) => locale === 'tr' ? tr : en
  const errors = {
    idle: '',
    taken: copy('This username is already in use.', 'Bu kullanıcı adı zaten kullanılıyor.'),
    invalid: copy('Use 3–30 letters, numbers, or underscores for your username.', 'Kullanıcı adında 3–30 Latin harfi, rakam veya alt çizgi kullan.'),
    error: copy('We couldn’t save your profile. Try again.', 'Profilin kaydedilemedi. Tekrar dene.'),
  }
  return <form action={action} className="form-stack">
    <label className="field">{copy('Display name', 'Görünen ad')}
      <input name="displayName" autoComplete="nickname" required maxLength={80} defaultValue={profile?.displayName} />
    </label>
    <label className="field">{copy('Username', 'Kullanıcı adı')}
      <input name="username" autoComplete="username" required minLength={3} maxLength={30}
        pattern="[a-zA-Z0-9_]{3,30}" defaultValue={profile?.username} aria-describedby="username-note" />
      <span className="field-note" id="username-note">{copy('Use 3–30 Latin letters, numbers, or underscores.', '3–30 Latin harfi, rakam veya alt çizgi kullan.')}</span>
    </label>
    <label className="field">{copy('Profile visibility', 'Profil görünürlüğü')}
      <select name="visibility" defaultValue={profile?.visibility ?? 'public'}>
        <option value="public">{copy('Public', 'Herkese açık')}</option>
        <option value="private">{copy('Private', 'Özel')}</option>
      </select>
      <span className="field-note">{copy('A private profile also hides your routes from public pages.', 'Özel bir profil, rotalarını herkese açık sayfalardan da gizler.')}</span>
    </label>
    {errors[state.code] && <p className="error-text" role="alert">{errors[state.code]}</p>}
    <button className="button" type="submit" disabled={pending}>{pending ? copy('Saving…', 'Kaydediliyor…') : copy('Save profile', 'Profili kaydet')}</button>
  </form>
}
