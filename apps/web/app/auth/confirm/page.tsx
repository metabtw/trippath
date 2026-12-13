import type { Metadata } from 'next'
import { MailCheck } from 'lucide-react'
import { AuthForm } from '../../../components/auth-form'
import { vocabulary } from '../../../lib/locale'

export const metadata: Metadata = { title: 'Confirm email', robots: { index: false, follow: false }, referrer: 'no-referrer' }

export default async function Confirm({ searchParams }: { searchParams: Promise<{ token_hash?: string; type?: string }> }) {
  const [{ token_hash, type }, { locale, copy }] = await Promise.all([searchParams, vocabulary()])
  const kind = type === 'recovery' ? 'recovery' : 'email'
  const hash = typeof token_hash === 'string' ? token_hash : undefined
  return <section className="shell auth-section">
    <div className="auth-card">
      <span className="empty-icon"><MailCheck size={22} aria-hidden /></span>
      <h1>{kind === 'recovery' ? copy('Reset your password', 'Parolanı sıfırla') : copy('Verify your email', 'E-postanı doğrula')}</h1>
      <p>{kind === 'recovery' ? copy('Continue to choose a new password.', 'Yeni bir parola seçmek için devam et.') : copy('Confirm this address to finish creating your TripPath account.', 'TripPath hesabını oluşturmak için bu adresi doğrula.')}</p>
      <AuthForm mode="confirm" locale={locale} hash={hash} kind={kind} />
    </div>
  </section>
}
