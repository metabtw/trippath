import type { Metadata } from 'next'
import Link from 'next/link'
import { LogOut } from 'lucide-react'
import { ProfileForm } from '../../../components/profile-form'
import { requireAccess } from '../../../lib/auth'
import { ownProfile } from '../../../lib/data'
import { vocabulary } from '../../../lib/locale'
import { signOut } from '../../auth/actions'

export const metadata: Metadata = { title: 'Your profile', robots: { index: false, follow: false } }

export default async function Page() {
  const [{ locale, copy }, token] = await Promise.all([vocabulary(), requireAccess('/account/profile')])
  const profile = await ownProfile(token)
  return <section className="shell auth-section">
    <div className="auth-card">
      <h1>{profile ? copy('Your profile', 'Profilin') : copy('Set up your profile', 'Profilini oluştur')}</h1>
      {profile?.visibility === 'public' && <Link className="text-link" href={'/u/' + profile.username}>
        {copy('View public profile', 'Herkese açık profili göster')}
      </Link>}
      <ProfileForm profile={profile} locale={locale} />
      <form action={signOut} className="auth-signout">
        <button className="button button-outline" type="submit"><LogOut size={17} aria-hidden />{copy('Sign out', 'Oturumu kapat')}</button>
      </form>
    </div>
  </section>
}
