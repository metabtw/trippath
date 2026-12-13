import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { destination, loadTrips } from '../lib/data'
import { vocabulary } from '../lib/locale'
import { DestinationCards } from './destinations'
import { TripCards } from './trip-cards'

export function destinationPath(country: string, city?: string) {
  return '/destinations/' + encodeURIComponent(country) + (city ? '/' + encodeURIComponent(city) : '')
}

export async function DestinationPage({ country, city, cursor }: { country: string; city?: string; cursor?: string }) {
  const [place, routes, { text, copy }] = await Promise.all([
    destination(country, city), loadTrips({ country, city, cursor }), vocabulary(),
  ])
  return <section className="shell page-section">
    <div className="page-heading">
      <Link className="text-link breadcrumb" href={city ? destinationPath(country) : '/destinations'}>
        <ArrowLeft size={15} aria-hidden />{city ? place.country.name : copy('Destinations', 'Destinasyonlar')}
      </Link>
      <h1>{place.city?.name ?? place.country.name}</h1>
    </div>
    {!city && <section className="section-block">
      <div className="section-heading"><h2>{copy('Cities', 'Şehirler')}</h2></div>
      <DestinationCards places={place.cities} country={place.country.key} />
    </section>}
    <div className="section-heading"><h2>{text.latest}</h2></div>
    <TripCards trips={routes.items} unavailable={routes.unavailable} />
    {routes.nextCursor && <Link className="button button-outline pagination" href={destinationPath(country, city) + '?cursor=' + encodeURIComponent(routes.nextCursor)}>
      {copy('Next page', 'Sonraki sayfa')}<ArrowRight size={16} aria-hidden />
    </Link>}
  </section>
}
