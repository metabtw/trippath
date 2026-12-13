import type { MetadataRoute } from 'next'
import { listTrips } from '@trippath/api-client'
import { slugify } from '@trippath/validation'
import { apiUrl, indexable, siteUrl } from '../lib/site'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!indexable()) return []
  const paths = new Set(['/', '/explore', '/destinations', '/about'])
  let cursor: string | undefined
  for (let page = 0; page < 10; page += 1) {
    const result = await listTrips(apiUrl(), { cursor, limit: '50' }).catch(() => null)
    if (!result) break
    for (const trip of result.items) {
      const country = encodeURIComponent(slugify(trip.country))
      const city = encodeURIComponent(slugify(trip.city))
      paths.add('/trip/' + encodeURIComponent(trip.slug))
      if (trip.author) paths.add('/u/' + trip.author.username)
      if (country) paths.add('/destinations/' + country)
      if (country && city) paths.add('/destinations/' + country + '/' + city)
    }
    if (!result.nextCursor) break
    cursor = result.nextCursor
  }
  return [...paths].map(path => ({ url: new URL(path, siteUrl()).href }))
}
