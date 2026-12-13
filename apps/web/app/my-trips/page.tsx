import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Plus, Route } from 'lucide-react'
import type { OwnedTrip } from '@trippath/types'
import { createTrip } from './actions'
import { requireAccess } from '../../lib/auth'
import { authenticated, ownProfile, profileRequired } from '../../lib/data'
import { vocabulary } from '../../lib/locale'

export const metadata: Metadata = { title: 'My trips', robots: { index: false, follow: false } }

export default async function MyTrips() {
  const [{ copy, text }, token] = await Promise.all([vocabulary(), requireAccess('/my-trips')])
  profileRequired(await ownProfile(token))
  const routes = await authenticated<Pick<OwnedTrip, 'id' | 'title' | 'city' | 'publication' | 'visibility'>[]>(token, '/me/trips')
  const labels = { draft: copy('Draft', 'Taslak'), published: copy('Published', 'Yayında'), archived: copy('Archived', 'Arşivde') }
  return <section className="shell page-section">
    <div className="managed-heading">
      <div className="page-heading"><h1>{copy('My trips', 'Rotalarım')}</h1><p>{copy('Open a draft, pick up a remix, or share a journey.', 'Taslağını aç, uyarlamana devam et veya bir seyahat paylaş.')}</p></div>
      <form action={createTrip}><button className="button" type="submit"><Plus size={18} aria-hidden />{text.create}</button></form>
    </div>
    <div className="managed-routes">
      {routes.length === 0 && <p className="empty-state">{copy('Your routes will appear here after you create your first draft.', 'İlk taslağını oluşturduğunda rotaların burada görünecek.')}</p>}
      {routes.map(route => <Link className="destination-card managed-route" key={route.id} href={'/my-trips/' + route.id}>
        <span className="empty-icon"><Route size={21} aria-hidden /></span>
        <div><h3>{route.title || copy('Untitled trip', 'Adsız rota')}</h3><p>{route.city || labels[route.publication]}</p></div>
        {route.city && <span className="status">{labels[route.publication]}</span>}
        <ArrowRight size={18} aria-hidden />
      </Link>)}
    </div>
  </section>
}
