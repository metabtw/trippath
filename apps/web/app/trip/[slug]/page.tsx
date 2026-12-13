import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, Bookmark, CalendarDays, ExternalLink, GitFork, MapPin, Route, Star, Wallet } from 'lucide-react'
import { categoryLabel } from '@trippath/localization'
import { brand } from '@trippath/config'
import { Budget } from '../../../components/expenses'
import { RouteMap } from '../../../components/route-map'
import { Share } from '../../../components/share'
import { accessToken } from '../../../lib/auth'
import { authenticated, publicTrip } from '../../../lib/data'
import { countLabel, dateLabel, money } from '../../../lib/format'
import { vocabulary } from '../../../lib/locale'
import { siteUrl } from '../../../lib/site'
import { remixRoute, saveRoute } from './actions'

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ action?: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const trip = await publicTrip((await params).slug)
  const description = trip.description.slice(0, 155) || 'Explore this trip in ' + trip.city + ', ' + trip.country + '.'
  const path = '/trip/' + encodeURIComponent(trip.slug)
  return {
    title: trip.title, description, alternates: { canonical: path },
    openGraph: { type: 'website', siteName: brand.name, title: trip.title, description, url: path },
  }
}

export default async function Details({ params, searchParams }: Props) {
  const [{ slug }, query, { locale, text, copy }, token] = await Promise.all([params, searchParams, vocabulary(), accessToken()])
  const trip = await publicTrip(slug)
  const path = '/trip/' + encodeURIComponent(trip.slug)
  if (slug !== trip.slug) redirect(path)
  const saved = token ? await authenticated<{ saved: boolean }>(token, '/me/saved/' + trip.id).catch(() => null) : null
  const style = process.env.TRIPPATH_PUBLIC_MAP_STYLE_URL
  const mapStyle = style?.startsWith('https://') && trip.days.some(day => day.stops.some(stop => stop.coordinates)) ? style : null
  const date = trip.startDate ? dateLabel(trip.startDate, locale) : null
  const lastDate = trip.endDate && trip.endDate !== trip.startDate ? dateLabel(trip.endDate, locale) : null
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: trip.title,
    description: trip.description || undefined,
    url: new URL(path, siteUrl()).href,
    itinerary: { '@type': 'ItemList', itemListElement: trip.days.flatMap(day => day.stops.map(stop => stop.name))
      .map((name, index) => ({ '@type': 'ListItem', position: index + 1, name })) },
  }

  return <article className="shell page-section trip-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
    <Link className="text-link breadcrumb" href="/explore"><ArrowLeft size={15} aria-hidden />{text.explore}</Link>
    <header className="trip-header">
      <div className="trip-title">
        <p className="location-line"><MapPin size={17} aria-hidden />{trip.city}, {trip.country}</p>
        <h1>{trip.title}</h1>
        <div className="trip-byline">
          {trip.author
            ? <Link className="text-link" href={'/u/' + trip.author.username}>{trip.author.displayName}</Link>
            : <span>{brand.name} · {text.guide}</span>}
          <span className={'status status-' + trip.experience}>{text[trip.experience]}</span>
          {date && <span>{date}{lastDate && ' – ' + lastDate}</span>}
        </div>
        {trip.description && <p className="trip-description">{trip.description}</p>}
        {trip.source && <p className="source-line">{copy('Adapted from a route by', 'Kaynak rota')} <Link className="text-link" href={'/trip/' + encodeURIComponent(trip.source.slug)}>{trip.source.author ?? brand.name}</Link></p>}
      </div>
      <div className="trip-header-icon"><Route size={56} strokeWidth={1.3} aria-hidden /></div>
    </header>
    <div className="trip-actions">
      <form action={remixRoute.bind(null, trip.id, trip.slug)}>
        <button className="button" type="submit"><GitFork size={18} aria-hidden />{text.remix}</button>
      </form>
      <form action={saveRoute.bind(null, trip.id, trip.slug, !saved?.saved)}>
        <button className="button button-outline" type="submit"><Bookmark size={17} fill={saved?.saved ? 'currentColor' : 'none'} aria-hidden />
          {saved?.saved ? text.unsave : text.save}
        </button>
      </form>
      <Share path={path} label={copy('Share', 'Paylaş')} copied={copy('Link copied', 'Bağlantı kopyalandı')} linkLabel={copy('Route link', 'Rota bağlantısı')} />
      {process.env.TRIPPATH_NATIVE_LINKS === 'true' && <a className="button button-quiet" href={brand.scheme + '://' + path.slice(1)}>{copy('Open in app', 'Uygulamada aç')}</a>}
    </div>
    {query.action === 'unavailable' && <p className="error-text" role="alert">{copy('We couldn’t complete that action. Try again.', 'Bu işlem tamamlanamadı. Tekrar dene.')}</p>}
    <div className="trip-overview">
      <span><CalendarDays size={18} aria-hidden />{countLabel(trip.dayCount, locale, 'day', 'days', 'gün')}</span>
      <span><MapPin size={18} aria-hidden />{countLabel(trip.stopCount, locale, 'stop', 'stops', 'durak')}</span>
      {trip.budget && <span><Wallet size={18} aria-hidden />{money(trip.budget.perPersonMinor, trip.budget.currency, locale)} {copy('per person', 'kişi başı')}</span>}
    </div>
    <div className="trip-detail-grid">
      <section aria-labelledby="timeline-title">
        <div className="section-heading">
          <div><h2 id="timeline-title">{text.timeline}</h2>{!trip.author && <p>{text.suggestedTimes}</p>}</div>
        </div>
        {mapStyle && <RouteMap days={trip.days} styleUrl={mapStyle} label={copy('Route map', 'Rota haritası')}
          note={copy('Suggested connections between geolocated stops.', 'Konumlu duraklar arasındaki önerilen bağlantılar.')}
          unavailable={copy('The map is temporarily unavailable.', 'Haritaya şu anda ulaşılamıyor.')} />}
        {!trip.days.length && <p className="empty-state">{text.noDays}</p>}
        {trip.days.map((day, dayIndex) => <section className="timeline-day" key={day.id}>
          <h3>{text.day} {dayIndex + 1}{day.title && ' · ' + day.title}</h3>
          <ol className="timeline-stops">
            {day.stops.map((stop, index) => <li id={'stop-' + stop.id} tabIndex={-1} key={stop.id}>
              <span className="timeline-number" aria-hidden>{index + 1}</span>
              <div className="stop-content">
                <p className="stop-category">{stop.time && stop.time + ' · '}{categoryLabel(stop.category, locale)}</p>
                <h4>{stop.name}</h4>
                {stop.rating !== null && <p className="personal-rating"><Star size={15} aria-hidden />{stop.rating}/10 · {copy('Personal rating', 'Kişisel puan')}</p>}
                {stop.notes && <p className="stop-notes">{stop.notes}</p>}
                {stop.coordinates && <a className="text-link directions" rel="noreferrer"
                  href={'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(stop.coordinates.latitude + ',' + stop.coordinates.longitude)}>
                  {copy('Directions', 'Yol tarifi')}<ExternalLink size={14} aria-hidden />
                </a>}
              </div>
            </li>)}
          </ol>
        </section>)}
      </section>
      <aside><Budget trip={trip} /></aside>
    </div>
  </article>
}
