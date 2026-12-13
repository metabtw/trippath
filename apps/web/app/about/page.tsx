import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { brand } from '@trippath/config'
import { vocabulary } from '../../lib/locale'

export const metadata: Metadata = { title: 'About', alternates: { canonical: '/about' } }

export default async function About() {
  const { locale, copy, text } = await vocabulary()
  return <article className="shell page-section prose-page">
    <h1>{copy('About TripPath', 'TripPath hakkında')}</h1>
    <p className="lead">{locale === 'tr' ? brand.trTagline : brand.tagline}</p>
    <p>{copy('TripPath is a community built around the order, decisions, and experiences that shape a journey. Discover the routes travelers choose to share, then use a route as the starting point for a trip of your own.', 'TripPath, bir seyahati şekillendiren kararlar ve deneyimler etrafında kurulan bir topluluk. Gezginlerin paylaştığı rotaları keşfet, sonra bir rotayı kendi seyahatinin başlangıç noktası olarak kullan.')}</p>
    <Link href="/explore" className="button">{text.explore}<ArrowRight size={17} aria-hidden /></Link>
  </article>
}
