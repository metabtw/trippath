import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowDown, ArrowRight, Compass, GitFork, MapPin, Route, Search } from 'lucide-react'
import { brand } from '@trippath/config'
import coast from '../public/italian-riviera.jpg'
import { TripCards } from '../components/trip-cards'
import { loadTrips } from '../lib/data'
import { vocabulary } from '../lib/locale'

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  openGraph: { images: [{ url: '/italian-riviera.jpg', width: 1150, height: 1731, alt: 'Manarola on the Italian Riviera' }] },
}

export default async function Home() {
  const [{ locale, text, copy }, routes] = await Promise.all([vocabulary(), loadTrips({ limit: '3' })])
  const steps = [
    { Icon: Compass, title: copy('Find a route', 'Bir rota bul'), detail: copy('Browse trip days, the stops in order, and the budget the author chose to share.', 'Gezi günlerine, durak sırasına ve gezginin paylaştığı bütçeye göz at.') },
    { Icon: GitFork, title: copy('Make it yours', 'Kendine uyarla'), detail: copy('Make a private copy, then adapt each day to your plans and budget.', 'Özel bir kopya oluştur, her günü kendi planlarına ve bütçene göre düzenle.') },
    { Icon: Route, title: copy('Share your experience', 'Deneyimini paylaş'), detail: copy('Record how it went and publish your route for the next traveler.', 'Seyahatin nasıl geçtiğini kaydet ve rotanı sonraki gezginle paylaş.') },
  ]

  return <>
    <section className="shell hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <p className="eyebrow"><span className="eyebrow-dot" />{text.regionEyebrow}</p>
        <h1 id="hero-title">{text.heroFirst}<br /><em>{text.heroSecond}</em></h1>
        <p className="hero-intro">{text.heroText}</p>
        <form action="/explore" className="hero-search" role="search">
          <label className="search-field">
            <Search size={19} aria-hidden />
            <span className="sr-only">{text.search}</span>
            <input type="search" name="q" placeholder={text.searchPlaceholder} maxLength={120} />
          </label>
          <button className="button" type="submit">{text.explore}<ArrowRight size={17} aria-hidden /></button>
        </form>
        <Link className="hero-secondary text-link" href="#how-it-works">
          {copy('How it works', 'Nasıl çalışır?')}<ArrowDown size={15} aria-hidden />
        </Link>
      </div>
      <figure className="hero-scene">
        <Image src={coast} alt={copy('Pastel houses perched on the rocky coast of Manarola', 'Manarola’nın kayalık kıyısındaki renkli evler')} fill preload sizes="(max-width: 760px) 93vw, (max-width: 1200px) 50vw, 610px" placeholder="blur" />
        <figcaption className="photo-location">
          <span className="photo-pin"><MapPin size={17} aria-hidden /></span>
          <span>{text.location}</span>
        </figcaption>
      </figure>
    </section>

    <section className="section latest-section" aria-labelledby="latest-title">
      <div className="shell">
        <div className="section-heading">
          <div><h2 id="latest-title">{text.latest}</h2><p>{text.latestSubtitle}</p></div>
          <Link href="/explore" className="text-link">{copy('View all routes', 'Tüm rotaları gör')}<ArrowRight size={17} aria-hidden /></Link>
        </div>
        <TripCards trips={routes.items} unavailable={routes.unavailable}
          emptyAction={{ href: '/my-trips', label: text.create }} />
      </div>
    </section>

    <section className="section shell how-section" id="how-it-works" aria-labelledby="how-title">
      <div className="how-header">
        <p className="eyebrow">{copy('HOW IT WORKS', 'NASIL ÇALIŞIR?')}</p>
        <h2 id="how-title">{locale === 'tr' ? brand.trTagline : brand.tagline}</h2>
      </div>
      <div className="step-grid">
        {steps.map(({ Icon, title, detail }) => <article className="step" key={title}>
          <span className="step-icon"><Icon size={24} aria-hidden /></span>
          <h3>{title}</h3><p>{detail}</p>
        </article>)}
      </div>
    </section>
  </>
}
