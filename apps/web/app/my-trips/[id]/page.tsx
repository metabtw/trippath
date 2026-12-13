import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { ApiError } from '@trippath/api-client'
import type { OwnedTrip } from '@trippath/types'
import { TripEditor } from '../../../components/trip-editor'
import { requireAccess } from '../../../lib/auth'
import { authenticated, ownProfile, profileRequired } from '../../../lib/data'
import { vocabulary } from '../../../lib/locale'
import { deleteTrip, unpublishTrip } from '../actions'

export const metadata: Metadata = { title: 'Edit trip', robots: { index: false, follow: false } }

export default async function RouteDraft({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [{ copy, locale }, token] = await Promise.all([vocabulary(), requireAccess('/my-trips/' + encodeURIComponent(id))])
  const profile = profileRequired(await ownProfile(token))
  const trip = await authenticated<OwnedTrip>(token, '/me/trips/' + encodeURIComponent(id)).catch(error => {
    if (error instanceof ApiError && error.status === 404) notFound()
    throw error
  })
  const visible = trip.visibility === 'public' && profile.visibility === 'public'
  return <section className="shell page-section editor-shell">
    <div className="page-heading">
      <Link className="text-link breadcrumb" href="/my-trips"><ArrowLeft size={16} aria-hidden />{copy('My trips', 'Rotalarım')}</Link>
      <h1>{trip.title || copy('Untitled trip', 'Adsız rota')}</h1>
    </div>
    {trip.publication === 'draft'
      ? <TripEditor initial={trip} locale={locale} profileIsPublic={profile.visibility === 'public'} />
      : <div className="editor-panel published-panel">
        <h2>{copy('Published route', 'Yayınlanan rota')}</h2>
        <p>{visible ? copy('Anyone can view this route.', 'Bu rotayı herkes görebilir.') : copy('Your privacy settings keep this route out of public discovery.', 'Gizlilik ayarların bu rotayı herkese açık keşiften gizliyor.')}</p>
        {visible && <Link className="text-link" href={'/trip/' + encodeURIComponent(trip.slug)}>
          {copy('View public route', 'Herkese açık rotayı göster')}<ArrowUpRight size={16} aria-hidden />
        </Link>}
        <form action={unpublishTrip.bind(null, id)}><button className="button button-outline" type="submit">{copy('Unpublish and edit', 'Yayından kaldır ve düzenle')}</button></form>
      </div>}
    <details className="route-delete">
      <summary>{copy('Delete trip', 'Rotayı sil')}</summary>
      <form action={deleteTrip.bind(null, id)}>
        <label className="check-field"><input type="checkbox" required />{copy('Permanently delete this trip and its itinerary.', 'Bu rotayı ve gezi planını kalıcı olarak sil.')}</label>
        <button className="button button-danger" type="submit">{copy('Delete trip', 'Rotayı sil')}</button>
      </form>
    </details>
  </section>
}
