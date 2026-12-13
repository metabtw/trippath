'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { ArrowRight, Mail } from 'lucide-react'
import type { Locale } from '@trippath/localization'
import { type AuthState, confirmEmail, requestReset, signIn, signUp, updatePassword } from '../app/auth/actions'

export const authModes = ['sign-in', 'sign-up', 'forgot-password', 'reset', 'confirm'] as const
type Mode = (typeof authModes)[number]

const actions = {
  'sign-in': signIn,
  'sign-up': signUp,
  'forgot-password': requestReset,
  reset: updatePassword,
  confirm: confirmEmail,
} as const

export function AuthForm({ mode, locale, next, hash, kind }: { mode: Mode; locale: Locale; next?: string; hash?: string; kind?: string }) {
  const copy = (en: string, tr: string) => locale === 'tr' ? tr : en
  const [state, action, pending] = useActionState<AuthState, FormData>(actions[mode], { code: 'idle' })
  const emailInput = mode === 'sign-in' || mode === 'sign-up' || mode === 'forgot-password'
  const passwordInput = mode === 'sign-in' || mode === 'sign-up' || mode === 'reset'
  const labels = {
    'sign-in': copy('Sign in', 'Giriş yap'),
    'sign-up': copy('Create my account', 'Hesabımı oluştur'),
    'forgot-password': copy('Send reset link', 'Sıfırlama bağlantısı gönder'),
    reset: copy('Save new password', 'Yeni parolayı kaydet'),
    confirm: kind === 'recovery' ? copy('Continue', 'Devam et') : copy('Confirm email', 'E-postayı doğrula'),
  }
  const errors = {
    idle: '',
    invalid: mode === 'sign-in'
      ? copy('Enter a valid email address and password.', 'Geçerli bir e-posta adresi ve parola gir.')
      : copy('Check the information you entered and use a new password of at least eight characters when required.', 'Bilgilerini kontrol et. Yeni parola gerekiyorsa en az sekiz karakter kullan.'),
    unavailable: copy('The account service is temporarily unavailable. Please try again.', 'Hesap servisine şu anda ulaşılamıyor. Tekrar dene.'),
    credentials: copy('The email or password is incorrect.', 'E-posta veya parola hatalı.'),
    check_email: '',
    expired: copy('The link has expired or has already been used. Request a new one.', 'Bağlantının süresi doldu veya bağlantı kullanıldı. Yeni bir bağlantı iste.'),
  }
  if (state.code === 'check_email') return <div className="form-notice" role="status">
    <Mail size={22} aria-hidden />
    <p>{mode === 'forgot-password'
      ? copy('If an account uses that address, a password reset link is on its way.', 'Bu adres bir hesaba aitse parola sıfırlama bağlantısı gönderildi.')
      : copy('Check your inbox for the link to verify your email address.', 'E-posta adresini doğrulamak için gelen kutundaki bağlantıyı aç.')}</p>
    <Link className="text-link" href="/auth/sign-in">{labels['sign-in']}</Link>
  </div>

  return <form action={action} className="form-stack">
    {next && <input type="hidden" name="next" value={next} />}
    {mode === 'confirm' && <><input type="hidden" name="token_hash" value={hash ?? ''} /><input type="hidden" name="type" value={kind ?? ''} /></>}
    {emailInput && <label className="field">{copy('Email address', 'E-posta adresi')}<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>}
    {passwordInput && <div className="field">
      <label htmlFor="account-password">{mode === 'reset' ? copy('New password', 'Yeni parola') : copy('Password', 'Parola')}</label>
      <input id="account-password" name="password" type="password" autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} required
        minLength={mode === 'sign-in' ? undefined : 8} maxLength={128}
        aria-describedby={mode === 'sign-in' ? undefined : 'password-note'} />
      {mode !== 'sign-in' && <span className="field-note" id="password-note">{copy('Use at least eight characters.', 'En az sekiz karakter kullan.')}</span>}
    </div>}
    {mode === 'sign-in' && <Link href="/auth/forgot-password" className="text-link">{copy('Forgot your password?', 'Parolanı mı unuttun?')}</Link>}
    {errors[state.code] && <p className="error-text" role="alert">{errors[state.code]}</p>}
    <button className="button" type="submit" disabled={pending}>
      {pending ? copy('Please wait…', 'Biraz bekle…') : labels[mode]}<ArrowRight size={17} aria-hidden />
    </button>
    {mode === 'sign-up' && <p>{copy('Already have an account?', 'Zaten hesabın var mı?')} <Link className="text-link" href="/auth/sign-in">{labels['sign-in']}</Link></p>}
    {mode === 'sign-in' && <p>{copy('New to TripPath?', 'TripPath’te yeni misin?')} <Link className="text-link" href="/auth/sign-up">{copy('Join TripPath', 'TripPath’e katıl')}</Link></p>}
    {mode === 'forgot-password' && <Link className="text-link" href="/auth/sign-in">{copy('Back to sign in', 'Girişe dön')}</Link>}
    {state.code === 'expired' && <Link className="text-link" href={kind === 'email' ? '/auth/sign-up' : '/auth/forgot-password'}>
      {kind === 'email' ? copy('Open registration', 'Kayıt ekranına git') : copy('Request a password reset', 'Parola sıfırlama iste')}
    </Link>}
  </form>
}
