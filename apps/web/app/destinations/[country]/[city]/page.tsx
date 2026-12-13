import type { Metadata } from 'next'
import { DestinationPage, destinationPath } from '../../../../components/destination-page'
import { destination } from '../../../../lib/data'

type Props = { params: Promise<{ country: string; city: string }>; searchParams: Promise<{ cursor?: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country, city } = await params
  const place = await destination(country, city)
  return { title: [place.city?.name, place.country.name].filter(Boolean).join(', '), alternates: { canonical: destinationPath(country, city) } }
}

export default async function City({ params, searchParams }: Props) {
  const [{ country, city }, { cursor }] = await Promise.all([params, searchParams])
  return <DestinationPage country={country} city={city} cursor={typeof cursor === 'string' ? cursor : undefined} />
}
