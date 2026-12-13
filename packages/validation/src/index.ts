import { z } from 'zod'
import { currencies } from './currencies.js'
export { currencies } from './currencies.js'

export const experience = z.enum(['planned', 'in_progress', 'completed'])
export const visibility = z.enum(['private', 'public'])
export const categories = ['attraction', 'museum', 'restaurant', 'cafe', 'hotel', 'hostel', 'beach', 'nature', 'shopping', 'transportation', 'entertainment', 'other'] as const
export const expenseCategories = ['accommodation', 'food', 'transportation', 'activities', 'shopping', 'entrance_fees', 'other'] as const
const supportedCurrencies = new Set<string>(currencies)

export const profileSchema = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,30}$/),
  displayName: z.string().trim().min(1).max(80),
  visibility,
})

const stopSchema = z.object({
  id: z.uuid(),
  name: z.string().trim().max(120),
  category: z.enum(categories),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable(),
  coordinates: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  }).nullable(),
  notes: z.string().trim().max(2000),
  rating: z.number().int().min(1).max(10).nullable(),
  sensitive: z.boolean(),
})

export const draftSchema = z.object({
  title: z.string().trim().max(120),
  description: z.string().trim().max(8000),
  country: z.string().trim().max(80),
  city: z.string().trim().max(80),
  startDate: z.iso.date().nullable(),
  endDate: z.iso.date().nullable(),
  experience,
  visibility,
  travelers: z.number().int().min(1).max(100),
  currency: z.string().refine(code => supportedCurrencies.has(code), 'Use a supported ISO currency'),
  shareExpenses: z.boolean(),
  expensesComplete: z.boolean(),
  days: z.array(z.object({
    id: z.uuid(),
    title: z.string().trim().max(120),
    stops: z.array(stopSchema).max(60),
  })).max(31),
  expenses: z.array(z.object({
    category: z.enum(expenseCategories),
    amountMinor: z.number().int().min(0).max(100_000_000),
  })).max(100),
  version: z.number().int().min(0).max(2_000_000_000),
}).refine(draft => new Set(draft.days.map(day => day.id)).size === draft.days.length, {
  message: 'Day IDs must be unique',
  path: ['days'],
}).refine(draft => {
  const ids = draft.days.flatMap(day => day.stops.map(stop => stop.id))
  return new Set(ids).size === ids.length
}, {
  message: 'Stop IDs must be unique',
  path: ['days'],
}).refine(draft => !draft.startDate || !draft.endDate || draft.startDate <= draft.endDate, {
  message: 'End date must be on or after the start date',
  path: ['endDate'],
})

export function canShareStop(stop: { category: string; sensitive: boolean }, completed: boolean): boolean {
  return !stop.sensitive && (completed || (stop.category !== 'hotel' && stop.category !== 'hostel'))
}

export const publishSchema = draftSchema.refine(draft =>
  Boolean(draft.title && slugify(draft.city) && slugify(draft.country)) &&
  draft.days.every(day => day.stops.every(stop => Boolean(stop.name))) &&
  draft.days.some(day => day.stops.some(stop =>
    draft.visibility === 'private' || canShareStop(stop, draft.experience === 'completed')
  )), 'Publishing requires a title, destination, named stops, and at least one visible stop'
)

export const destinationKey = z.string().max(120).regex(/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u)
export const usernameKey = z.string().regex(/^[a-z0-9_]{3,30}$/)

export const routeLocale = z.enum(['en', 'tr']).default('en')

export const listSchema = z.object({
  locale: routeLocale,
  country: destinationKey.optional(),
  city: destinationKey.optional(),
  author: usernameKey.optional(),
  q: z.string().trim().max(120).optional(),
  experience: experience.optional(),
  cursor: z.string().max(150).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(12),
})
export const cursorSchema = z.tuple([z.iso.datetime({ offset: true }), z.uuid()])

export function summarizeExpenses(amounts: number[], travelers: number) {
  const totalMinor = amounts.reduce((total, value) => total + value, 0)
  return { totalMinor, perPersonMinor: Math.round(totalMinor / travelers) }
}

export function slugify(value: string): string {
  const normalized = value.toLowerCase().replace(/ı/g, 'i').normalize('NFKD').replace(/\p{M}/gu, '')
  return normalized.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
}

export function parseExpenseMinor(input: string, currency: string): number | null {
  if (!supportedCurrencies.has(currency)) return null
  const decimal = input.trim().replace(',', '.')
  if (!/^\d+(\.\d+)?$/.test(decimal)) return null
  const fractionDigits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2
  const [whole, fraction = ''] = decimal.split('.')
  const amount = Number(whole + fraction.padEnd(fractionDigits, '0'))
  return fraction.length <= fractionDigits && Number.isSafeInteger(amount) && amount <= 100_000_000 ? amount : null
}
