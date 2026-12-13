import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Search, SlidersHorizontal } from 'lucide-react'
import type { Experience } from '@trippath/types'
import { TripCards } from '../../components/trip-cards'
import { loadTrips } from '../../lib/data'
import { vocabulary } from '../../lib/locale'

export const metadata: Metadata = { title: 'Explore', alternates: { canonical: '/explore' } }

export default async function Explore({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ text, copy }, input] = await Promise.all([vocabulary(), searchParams])
  const q = typeof input.q === 'string' ? input.q.trim().slice(0, 120) : ''
  const experience = (['planned', 'in_progress', 'completed'] as const).find(value => value === input.experience)
  const cursor = typeof input.cursor === 'string' ? input.cursor : undefined
  const result = await loadTrips({ q, experience, cursor, limit: '18' })
  function href(query: string, state?: Experience, pointer?: string) {
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    if (state) params.set('experience', state)
    if (pointer) params.set('cursor', pointer)
    return '/explore' + (params.size ? '?' + params.toString() : '')
  }

  return <section className="shell page-section">
    <div className="page-heading"><h1>{text.explore}</h1><p>{copy('Find a trip by city, country, or route name.', 'Şehir, ülke veya rota adına göre bir gezi bul.')}</p></div>
    <form className="filters" action="/explore" role="search">
      <label className="search-field surface-field">
        <Search size={19} aria-hidden /><span className="sr-only">{text.search}</span>
        <input name="q" type="search" placeholder={text.searchPlaceholder} maxLength={120} defaultValue={q} />
      </label>
      <label className="search-field surface-field filter-select">
        <SlidersHorizontal size={17} aria-hidden /><span className="sr-only">{copy('Trip status', 'Gezi durumu')}</span>
        <select name="experience" defaultValue={experience ?? ''}>
          <option value="">{copy('All trip statuses', 'Tüm gezi durumları')}</option>
          <option value="completed">{text.completed}</option>
          <option value="planned">{text.planned}</option>
          <option value="in_progress">{text.in_progress}</option>
        </select>
      </label>
      <button className="button" type="submit">{copy('Search', 'Ara')}</button>
      {(q || experience) && <Link href="/explore" className="button button-quiet">{copy('Clear filters', 'Filtreleri temizle')}</Link>}
    </form>
    <div className="section-heading"><h2>{q ? copy('Search results', 'Arama sonuçları') : text.latest}</h2></div>
    <TripCards trips={result.items} unavailable={result.unavailable} />
    <nav className="pagination" aria-label={copy('Result pages', 'Sonuç sayfaları')}>
      {cursor && <Link className="button button-quiet" href={href(q, experience)}>{copy('First page', 'İlk sayfa')}</Link>}
      {result.nextCursor && <Link className="button button-outline" href={href(q, experience, result.nextCursor)}>
        {copy('Next page', 'Sonraki sayfa')}<ArrowRight size={16} aria-hidden />
      </Link>}
    </nav>
  </section>
}
