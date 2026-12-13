import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { CursorPage, TripSummary } from '@trippath/types'
import { TripCards } from '../../components/trip-cards'
import { requireAccess } from '../../lib/auth'
import { authenticated, ownProfile, profileRequired } from '../../lib/data'
import { vocabulary } from '../../lib/locale'

export const metadata: Metadata = { title: 'Saved routes', robots: { index: false, follow: false } }

export default async function Saved({ searchParams }: { searchParams: Promise<{ cursor?: string }> }) {
  const [{ text, copy, locale }, token, { cursor }] = await Promise.all([vocabulary(), requireAccess('/saved'), searchParams])
  profileRequired(await ownProfile(token))
  const query = new URLSearchParams({ locale })
  if (typeof cursor === 'string') query.set('cursor', cursor)
  const routes = await authenticated<CursorPage<TripSummary>>(token, '/me/saved?' + query.toString())
  return <section className="shell page-section">
    <div className="page-heading"><h1>{text.saved}</h1><p>{copy('Find the public routes you’ve saved for later.', 'Sonrası için kaydettiğin herkese açık rotaları bul.')}</p></div>
    <TripCards trips={routes.items} emptyAction={{ href: '/explore', label: text.heroAction }} />
    {routes.nextCursor && <Link className="button button-outline pagination" href={'/saved?cursor=' + encodeURIComponent(routes.nextCursor)}>
      {copy('Next page', 'Sonraki sayfa')}<ArrowRight size={17} aria-hidden />
    </Link>}
  </section>
}
