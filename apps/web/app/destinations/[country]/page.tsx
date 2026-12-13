import type { Metadata } from 'next'
import { DestinationPage, destinationPath } from '../../../components/destination-page'
import { destination } from '../../../lib/data'

type Props = { params: Promise<{ country: string }>; searchParams: Promise<{ cursor?: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country } = await params
  const place = await destination(country)
  return { title: place.country.name, alternates: { canonical: destinationPath(country) } }
}

export default async function Country({ params, searchParams }: Props) {
  const [{ country }, { cursor }] = await Promise.all([params, searchParams])
  return <DestinationPage country={country} cursor={typeof cursor === 'string' ? cursor : undefined} />
}
