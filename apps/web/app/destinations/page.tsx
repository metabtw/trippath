import type { Metadata } from 'next'
import { apiRequest } from '@trippath/api-client'
import type { Destination } from '@trippath/types'
import { DestinationCards } from '../../components/destinations'
import { apiUrl } from '../../lib/site'
import { vocabulary } from '../../lib/locale'

export const metadata: Metadata = { title: 'Destinations', alternates: { canonical: '/destinations' } }

export default async function Destinations() {
  const [places, { copy }] = await Promise.all([
    apiRequest<Destination[]>(apiUrl(), '/destinations', { cache: 'no-store' }), vocabulary(),
  ])
  return <section className="shell page-section">
    <div className="page-heading"><h1>{copy('Destinations', 'Destinasyonlar')}</h1><p>{copy('Browse destinations with routes shared by travelers.', 'Gezginlerin rota paylaştığı destinasyonlara göz at.')}</p></div>
    <DestinationCards places={places} />
  </section>
}
