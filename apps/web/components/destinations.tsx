import Link from 'next/link'
import { ArrowRight, MapPin } from 'lucide-react'
import type { Destination } from '@trippath/types'
import { countLabel } from '../lib/format'
import { vocabulary } from '../lib/locale'

export async function DestinationCards({ places, country }: { places: Destination[]; country?: string }) {
  const { locale, copy } = await vocabulary()
  if (!places.length) return <p className="empty-state">{copy('Destinations will appear here as travelers publish their routes.', 'Gezginler rotalarını yayınladıkça destinasyonlar burada görünecek.')}</p>
  return <div className="destination-grid">
    {places.map(place => <Link key={place.key} className="destination-card"
      href={'/destinations/' + (country ? encodeURIComponent(country) + '/' : '') + encodeURIComponent(place.key)}>
      <span className="empty-icon"><MapPin size={19} aria-hidden /></span>
      <div><h3>{place.name}</h3><p>{countLabel(place.routeCount, locale, 'route', 'routes', 'rota')}</p></div>
      <ArrowRight size={17} aria-hidden />
    </Link>)}
  </div>
}
