import type { Metadata } from 'next'
import type { CSSProperties, ReactNode } from 'react'
import icon from '../../../packages/config/assets/icon.png'
import { brand } from '@trippath/config'
import { colors, darkColors } from '@trippath/design-tokens'
import '@fontsource-variable/manrope'
import '@fontsource-variable/newsreader'
import '@fontsource-variable/newsreader/wght-italic.css'
import './globals.css'
import { SiteFooter, SiteHeader } from '../components/chrome'
import { language } from '../lib/locale'
import { indexable, siteUrl } from '../lib/site'

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: brand.name + ' — Travel routes from real people', template: '%s | ' + brand.name },
  description: brand.tagline,
  applicationName: brand.name,
  icons: { icon: [{ url: icon.src, type: 'image/png' }] },
  robots: indexable() ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: { type: 'website', siteName: brand.name, title: brand.name, description: brand.tagline },
}

const tokens = Object.fromEntries([
  ...Object.entries(colors).map(([name, value]) => ['--light-' + name, value]),
  ...Object.entries(darkColors).map(([name, value]) => ['--dark-' + name, value]),
]) as CSSProperties

export default async function Layout({ children }: { children: ReactNode }) {
  const locale = await language()
  return <html lang={locale} style={tokens}>
    <body>
      <a className="skip-link" href="#main-content">{locale === 'tr' ? 'İçeriğe geç' : 'Skip to content'}</a>
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>{children}</main>
      <SiteFooter />
    </body>
  </html>
}
