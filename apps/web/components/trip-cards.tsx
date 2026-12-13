import Link from 'next/link'
import { ArrowRight, ArrowUpRight, CalendarDays, MapPin, Route, SearchX, WifiOff } from 'lucide-react'
import { brand } from '@trippath/config'
import type { TripSummary } from '@trippath/types'
import { countLabel, money } from '../lib/format'
import { vocabulary } from '../lib/locale'

export async function TripCards({ trips, unavailable = false, emptyAction }: {
  trips: TripSummary[]
  unavailable?: boolean
  emptyAction?: { href: string; label: string }
}) {
  const { text, copy, locale } = await vocabulary()
  if (!trips.length) {
    return <div className="empty-state">
      <span className="empty-icon">{unavailable ? <WifiOff size={24} aria-hidden /> : <SearchX size={24} aria-hidden />}</span>
      <div>
        <h3>{unavailable ? text.unavailable : text.empty}</h3>
        {!unavailable && emptyAction && <Link className="text-link" href={emptyAction.href}>{emptyAction.label}<ArrowRight size={15} aria-hidden /></Link>}
      </div>
    </div>
  }

  return <div className="trip-grid">
    {trips.map(trip => <article key={trip.id} className="trip-card">
      <div className="trip-card-top">
        <span className="trip-card-icon"><Route size={23} aria-hidden /></span>
        <span className={'status status-' + trip.experience}>{text[trip.experience]}</span>
      </div>
      <p className="location-line"><MapPin size={15} aria-hidden />{trip.city}, {trip.country}</p>
      <h3><Link className="card-hit-area" href={'/trip/' + encodeURIComponent(trip.slug)}>{trip.title}</Link></h3>
      <p className="trip-author">{trip.author ? copy('By ', 'Yazan ') + trip.author.displayName : brand.name + ' · ' + text.guide}</p>
      <div className="trip-card-meta">
        <span><CalendarDays size={15} aria-hidden />{countLabel(trip.dayCount, locale, 'day', 'days', 'gün')}</span>
        <span><MapPin size={15} aria-hidden />{countLabel(trip.stopCount, locale, 'stop', 'stops', 'durak')}</span>
        {trip.budget && <span>{money(trip.budget.perPersonMinor, trip.budget.currency, locale)} {copy('per person', 'kişi başı')}</span>}
        <ArrowUpRight className="card-arrow" size={17} aria-hidden />
      </div>
    </article>)}
  </div>
}
