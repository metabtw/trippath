import Link from 'next/link'
import { ArrowUpRight, Globe } from 'lucide-react'
import { brand } from '@trippath/config'
import { setLanguage } from '../app/actions'
import { accessToken } from '../lib/auth'
import { vocabulary } from '../lib/locale'
import { Brand } from './brand'

export async function SiteHeader() {
  const [{ text, copy }, token] = await Promise.all([vocabulary(), accessToken()])
  return <header className="site-header">
    <div className="shell header-inner">
      <Brand />
      <nav aria-label={copy('Main navigation', 'Ana menü')} className="site-nav">
        <Link href="/explore">{text.explore}</Link>
        <Link href="/destinations">{copy('Destinations', 'Destinasyonlar')}</Link>
        {token
          ? <Link href="/saved">{text.saved}</Link>
          : <Link href="/#how-it-works">{copy('How it works', 'Nasıl çalışır?')}</Link>}
      </nav>
      <div className="header-actions">
        {token
          ? <><Link className="header-signin" href="/my-trips">{copy('My trips', 'Rotalarım')}</Link>
            <Link className="button button-small" href="/account/profile">{copy('Account', 'Hesap')}</Link></>
          : <><Link className="header-signin" href="/auth/sign-in">{text.signIn}</Link>
            <Link className="button button-small" href="/auth/sign-up">{text.join}<ArrowUpRight size={15} aria-hidden /></Link></>}
      </div>
    </div>
  </header>
}

export async function SiteFooter() {
  const { locale, text, copy } = await vocabulary()
  return <footer className="site-footer">
    <div className="shell footer-inner">
      <div>
        <Brand light />
        <p className="footer-tagline">{locale === 'tr' ? brand.trTagline : brand.tagline}</p>
      </div>
      <nav aria-label={copy('Footer navigation', 'Alt menü')} className="footer-links">
        <Link href="/explore">{text.explore}</Link>
        <Link href="/destinations">{copy('Destinations', 'Destinasyonlar')}</Link>
        <Link href="/about">{copy('About', 'Hakkında')}</Link>
      </nav>
      <form action={setLanguage} className="language-picker" aria-label={copy('Language', 'Dil')}>
        <Globe size={16} aria-hidden />
        <button name="locale" value={locale === 'en' ? 'tr' : 'en'} lang={locale === 'en' ? 'tr' : 'en'}>
          {locale === 'en' ? 'Türkçe' : 'English'}
        </button>
      </form>
    </div>
  </footer>
}
