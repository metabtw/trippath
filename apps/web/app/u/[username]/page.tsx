import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { TripCards } from '../../../components/trip-cards'
import { loadTrips, publicProfile } from '../../../lib/data'
import { vocabulary } from '../../../lib/locale'

type Props = { params: Promise<{ username: string }>; searchParams: Promise<{ cursor?: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = await publicProfile((await params).username)
  return { title: profile.displayName, alternates: { canonical: '/u/' + profile.username } }
}

export default async function Traveler({ params, searchParams }: Props) {
  const [{ username }, { cursor }, { text, copy }] = await Promise.all([params, searchParams, vocabulary()])
  const [profile, routes] = await Promise.all([publicProfile(username), loadTrips({ author: username, cursor: typeof cursor === 'string' ? cursor : undefined })])
  const metrics = [
    [profile.completedTrips, copy('Completed trips', 'Tamamlanan rotalar')],
    [profile.publishedDays, copy('Published days', 'Yayınlanan günler')],
    [profile.visitedCountries, copy('Countries visited', 'Ziyaret edilen ülkeler')],
    [profile.visitedCities, copy('Cities visited', 'Ziyaret edilen şehirler')],
  ] as const
  return <section className="shell page-section">
    <div className="profile-banner">
      <div className="profile-initial" aria-hidden>{Array.from(profile.displayName)[0]?.toUpperCase()}</div>
      <div><h1>{profile.displayName}</h1><p>@{profile.username}</p></div>
    </div>
    <dl className="stats-grid">{metrics.map(([value, label]) => <div className="stat" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <div className="section-heading"><h2>{text.latest}</h2></div>
    <TripCards trips={routes.items} unavailable={routes.unavailable} />
    {routes.nextCursor && <Link className="button button-outline pagination" href={'/u/' + username + '?cursor=' + encodeURIComponent(routes.nextCursor)}>
      {copy('Next page', 'Sonraki sayfa')}<ArrowRight size={16} aria-hidden />
    </Link>}
  </section>
}
