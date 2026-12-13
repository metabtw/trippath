export type RouteLocale = 'en' | 'tr'
export type Experience = 'planned' | 'in_progress' | 'completed'
export type Visibility = 'private' | 'public'
export type Publication = 'draft' | 'published' | 'archived'

export interface Profile {
  username: string
  displayName: string
  visibility: Visibility
}

export interface Stop {
  id: string
  name: string
  category: 'attraction' | 'museum' | 'restaurant' | 'cafe' | 'hotel' | 'hostel' | 'beach' | 'nature' | 'shopping' | 'transportation' | 'entertainment' | 'other'
  time: string | null
  coordinates: { latitude: number; longitude: number } | null
  notes: string
  rating: number | null
  sensitive: boolean
}

export interface TripDay {
  id: string
  title: string
  stops: Stop[]
}

export interface Expense {
  category: 'accommodation' | 'food' | 'transportation' | 'activities' | 'shopping' | 'entrance_fees' | 'other'
  amountMinor: number
}

export interface TripDraft {
  title: string
  description: string
  country: string
  city: string
  startDate: string | null
  endDate: string | null
  experience: Experience
  visibility: Visibility
  travelers: number
  currency: string
  shareExpenses: boolean
  expensesComplete: boolean
  days: TripDay[]
  expenses: Expense[]
  version: number
}

export interface TripSummary {
  id: string
  slug: string
  title: string
  city: string
  country: string
  experience: Experience
  author: Pick<Profile, 'username' | 'displayName'> | null
  dayCount: number
  stopCount: number
  budget: { totalMinor: number; perPersonMinor: number; currency: string; complete: boolean } | null
}

export interface PublicTrip extends TripSummary {
  description: string
  startDate: string | null
  endDate: string | null
  days: TripDay[]
  expenses: Expense[]
  source: { slug: string; author: string | null } | null
}

export interface PublicProfile {
  username: string
  displayName: string
  completedTrips: number
  publishedDays: number
  visitedCountries: number
  visitedCities: number
}

export interface Destination {
  key: string
  name: string
  routeCount: number
}

export interface DestinationDetail {
  country: Destination
  city: Destination | null
  cities: Destination[]
}

export interface OwnedTrip extends TripDraft {
  id: string
  slug: string
  publication: Publication
}

export interface CursorPage<T> {
  items: T[]
  nextCursor: string | null
}

export type VisitStatus = 'pending' | 'visited' | 'skipped'

export interface TripProgress {
  days: Record<string, boolean>
  stops: Record<string, VisitStatus>
}
