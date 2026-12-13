import type { Locale } from '@trippath/localization'

export function money(amountMinor: number, currency: string, locale: Locale) {
  const format = new Intl.NumberFormat(locale, { style: 'currency', currency })
  return format.format(amountMinor / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2))
}

export function dateLabel(date: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(date))
}

export function countLabel(count: number, locale: Locale, singular: string, plural: string, turkish: string) {
  return count + ' ' + (locale === 'tr' ? turkish : count === 1 ? singular : plural)
}
