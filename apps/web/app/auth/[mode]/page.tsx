import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Compass } from 'lucide-react'
import { AuthForm } from '../../../components/auth-form'
import { vocabulary } from '../../../lib/locale'
import { safePath } from '../../../lib/site'

export const metadata: Metadata = { title: 'Account', robots: { index: false, follow: false } }

export default async function AuthPage({ params, searchParams }: {
  params: Promise<{ mode: string }>
  searchParams: Promise<{ next?: string }>
}) {
  const [{ mode }, { next }, { locale, copy }] = await Promise.all([params, searchParams, vocabulary()])
  if (mode !== 'sign-in' && mode !== 'sign-up' && mode !== 'forgot-password' && mode !== 'reset') notFound()
  const titles = {
    'sign-in': copy('Welcome back', 'Tekrar hoş geldin'),
    'sign-up': copy('Join TripPath', 'TripPath’e katıl'),
    'forgot-password': copy('Reset your password', 'Parolanı sıfırla'),
    reset: copy('Choose a new password', 'Yeni bir parola seç'),
  }
  const description = {
    'sign-in': copy('Pick up your routes and saved trips.', 'Rotalarına ve kaydettiklerine geri dön.'),
    'sign-up': copy('Save the routes you love and share journeys of your own.', 'Beğendiğin rotaları kaydet ve kendi seyahatlerini paylaş.'),
    'forgot-password': copy('We’ll email you a link to change your password.', 'Parolanı değiştirmek için e-postayla bir bağlantı göndereceğiz.'),
    reset: copy('Set a new password for your account.', 'Hesabın için yeni bir parola belirle.'),
  }
  return <section className="shell auth-section">
    <div className="auth-card">
      <span className="empty-icon"><Compass size={22} aria-hidden /></span>
      <h1>{titles[mode]}</h1><p>{description[mode]}</p>
      <AuthForm mode={mode} locale={locale} next={safePath(next)} />
    </div>
  </section>
}
