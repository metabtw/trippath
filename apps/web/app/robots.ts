import type { MetadataRoute } from 'next'
import { indexable, siteUrl } from '../lib/site'

export default function robots(): MetadataRoute.Robots {
  if (!indexable()) return { rules: { userAgent: '*', disallow: '/' } }
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/auth/', '/account/', '/my-trips', '/saved', '/api/'] },
    sitemap: new URL('/sitemap.xml', siteUrl()).href,
  }
}
