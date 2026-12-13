export function siteUrl() {
  return new URL(process.env.TRIPPATH_SITE_URL ?? 'http://localhost:3000')
}

export function indexable() {
  return process.env.TRIPPATH_INDEXABLE === 'true' && siteUrl().protocol === 'https:'
}

export function safePath(value: unknown, fallback = '/my-trips'): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')
    || value.includes('\\') || /[\r\n\t]/.test(value)) return fallback
  return value
}

export function apiUrl() {
  return process.env.TRIPPATH_API_URL ?? 'http://127.0.0.1:4000/api/v1'
}
