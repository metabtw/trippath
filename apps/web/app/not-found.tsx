import Link from 'next/link'
import { Compass } from 'lucide-react'
import { vocabulary } from '../lib/locale'

export default async function NotFound() {
  const { copy, text } = await vocabulary()
  return <section className="shell page-section prose-page">
    <span className="empty-icon"><Compass aria-hidden /></span>
    <h1>{copy('This page is unavailable', 'Bu sayfaya ulaşılamıyor')}</h1>
    <Link className="button" href="/explore">{text.heroAction}</Link>
  </section>
}
