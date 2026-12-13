import { randomUUID } from 'node:crypto'
import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common'
import { sql, type SQL } from 'drizzle-orm'
import type { CursorPage, Destination, DestinationDetail, Expense, OwnedTrip, Profile, PublicProfile, PublicTrip, RouteLocale, TripDay, TripDraft, TripProgress, TripSummary, VisitStatus } from '@trippath/types'
import { cursorSchema, listSchema, publishSchema, slugify, summarizeExpenses } from '@trippath/validation'
import type { z } from 'zod'
import { Database } from './database.js'
import { parse, tripSlug } from './input.js'

interface OwnedRow extends Omit<OwnedTrip, 'slug' | 'days' | 'expenses'>, Record<string, unknown> {}
interface PublicRow extends Record<string, unknown> {
  id: string
  title: string
  canonicalTitle: string
  description: string
  city: string
  country: string
  experience: TripSummary['experience']
  startDate: string | null
  endDate: string | null
  username: string | null
  displayName: string | null
  travelers: number
  currency: string
  expensesComplete: boolean
  dayCount: number
  stopCount: number
  amounts: number[]
  publishedAt: string
}

const ownedColumns = sql`
  id, title, description, country, city, start_date::text AS "startDate",
  end_date::text AS "endDate", experience, visibility, travelers, currency,
  share_expenses AS "shareExpenses", expenses_complete AS "expensesComplete", publication, version
`
const published = sql`t.publication = 'published' AND t.visibility = 'public'`
const publiclyVisible = sql`${published} AND (t.guide_key IS NOT NULL OR p.visibility = 'public')`
const shareableStop = sql`NOT s.sensitive AND (t.experience = 'completed' OR s.category NOT IN ('hotel', 'hostel'))`
const shareableExpense = sql`t.share_expenses AND (t.experience = 'completed' OR e.category <> 'accommodation')`
function localized(locale: RouteLocale, original: SQL, translation: SQL) {
  return locale === 'tr' ? sql`coalesce(${translation}, ${original})` : original
}

function publicFields(locale: RouteLocale) {
  return sql`
  t.id, t.title AS "canonicalTitle", t.experience,
  ${localized(locale, sql`t.title`, sql`t.content_tr->>'title'`)} AS title,
  ${localized(locale, sql`t.description`, sql`t.content_tr->>'description'`)} AS description,
  ${localized(locale, sql`t.city`, sql`t.content_tr->>'city'`)} AS city,
  ${localized(locale, sql`t.country`, sql`t.content_tr->>'country'`)} AS country,
  CASE WHEN t.experience = 'completed' THEN t.start_date::text END AS "startDate",
  CASE WHEN t.experience = 'completed' THEN t.end_date::text END AS "endDate",
  t.travelers, t.currency, p.username, p.display_name AS "displayName",
  (t.expenses_complete AND (t.experience = 'completed' OR NOT EXISTS (
    SELECT 1 FROM trippath.expenses e WHERE e.trip_id = t.id AND e.category = 'accommodation'
  ))) AS "expensesComplete",
  to_char(t.published_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "publishedAt",
  (SELECT count(*)::int FROM trippath.days d WHERE d.trip_id = t.id AND EXISTS (
    SELECT 1 FROM trippath.stops s WHERE s.day_id = d.id AND ${shareableStop}
  )) AS "dayCount",
  (SELECT count(*)::int FROM trippath.days d JOIN trippath.stops s ON s.day_id = d.id
    WHERE d.trip_id = t.id AND ${shareableStop}) AS "stopCount",
  ARRAY(SELECT amount_minor FROM trippath.expenses e WHERE e.trip_id = t.id AND ${shareableExpense}) AS amounts
  `
}

function summary(row: PublicRow): TripSummary {
  return {
    id: row.id, slug: tripSlug(row.canonicalTitle, row.id), title: row.title, city: row.city, country: row.country,
    experience: row.experience, author: row.username && row.displayName ? { username: row.username, displayName: row.displayName } : null,
    dayCount: row.dayCount, stopCount: row.stopCount,
    budget: row.amounts.length ? {
      ...summarizeExpenses(row.amounts, row.travelers), currency: row.currency, complete: row.expensesComplete,
    } : null,
  }
}

type Transaction = Parameters<Parameters<Database['db']['transaction']>[0]>[0]
type Connection = Database['db'] | Transaction

async function itinerary(db: Connection, id: string, publicOnly: boolean, locale: RouteLocale = 'en') {
  const dayTitle = localized(locale, sql`d.title`, sql`d.content_tr->>'title'`)
  const stopName = localized(locale, sql`s.name`, sql`s.content_tr->>'name'`)
  const stopNotes = localized(locale, sql`s.notes`, sql`s.content_tr->>'notes'`)
  const stopVisibility = publicOnly ? sql`AND ${shareableStop}` : sql``
  // Omit day titles with hidden stops because authors may include sensitive information there.
  const title = publicOnly ? sql`CASE WHEN EXISTS (
    SELECT 1 FROM trippath.stops s WHERE s.day_id = d.id AND NOT (${shareableStop})
  ) THEN '' ELSE ${dayTitle} END` : dayTitle
  const days = await db.execute<TripDay & Record<string, unknown>>(sql`
    SELECT d.id, ${title} AS title, details.stops
    FROM trippath.days d JOIN trippath.trips t ON t.id = d.trip_id
    CROSS JOIN LATERAL (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', ${stopName}, 'category', s.category, 'time', to_char(s.visit_time, 'HH24:MI'),
        'notes', ${stopNotes}, 'rating', s.rating, 'sensitive', s.sensitive,
        'coordinates', CASE WHEN s.coordinates IS NOT NULL THEN jsonb_build_object(
          'latitude', ST_Y(s.coordinates::geometry), 'longitude', ST_X(s.coordinates::geometry)
        ) END
      ) ORDER BY s.position), '[]'::jsonb) AS stops
      FROM trippath.stops s WHERE s.day_id = d.id ${stopVisibility}
    ) details
    WHERE d.trip_id = ${id} ${publicOnly ? sql`AND details.stops <> '[]'::jsonb` : sql``}
    ORDER BY d.position
  `)
  return days.rows
}

async function expenses(db: Connection, id: string, publicOnly = false) {
  const { rows } = await db.execute<Expense & Record<string, unknown>>(sql`
    SELECT e.category, e.amount_minor AS "amountMinor" FROM trippath.expenses e
    JOIN trippath.trips t ON t.id = e.trip_id
    WHERE e.trip_id = ${id} ${publicOnly ? sql`AND ${shareableExpense}` : sql``}
    ORDER BY e.position
  `)
  return rows
}

async function writeItinerary(db: Transaction, id: string, days: TripDay[]) {
  const dayIds = JSON.stringify(days.map(day => day.id))
  const stopIds = JSON.stringify(days.flatMap(day => day.stops.map(stop => stop.id)))
  const payload = JSON.stringify(days)
  const savedDays = await db.execute(sql`
    INSERT INTO trippath.days(id, trip_id, position, title)
    SELECT (value->>'id')::uuid, ${id}, position, value->>'title'
    FROM jsonb_array_elements(${payload}::jsonb) WITH ORDINALITY AS src(value, position)
    ON CONFLICT (id) DO UPDATE SET position = EXCLUDED.position, title = EXCLUDED.title
      WHERE trippath.days.trip_id = EXCLUDED.trip_id
  `)
  if (savedDays.rowCount !== days.length) throw new ConflictException('Day IDs are already in use')

  const savedStops = await db.execute(sql`
    INSERT INTO trippath.stops(id, day_id, position, name, category, visit_time, coordinates, notes, rating, sensitive)
    SELECT (stop.data->>'id')::uuid, (day.data->>'id')::uuid, stop.position,
      stop.data->>'name', stop.data->>'category', (stop.data->>'time')::time,
      ST_SetSRID(ST_MakePoint((stop.data#>>'{coordinates,longitude}')::double precision,
        (stop.data#>>'{coordinates,latitude}')::double precision), 4326)::geography,
      stop.data->>'notes', (stop.data->>'rating')::smallint, (stop.data->>'sensitive')::boolean
    FROM jsonb_array_elements(${payload}::jsonb) AS day(data)
    CROSS JOIN LATERAL jsonb_array_elements(day.data->'stops') WITH ORDINALITY AS stop(data, position)
    ON CONFLICT (id) DO UPDATE SET day_id = EXCLUDED.day_id, position = EXCLUDED.position,
      name = EXCLUDED.name, category = EXCLUDED.category, visit_time = EXCLUDED.visit_time,
      coordinates = EXCLUDED.coordinates, notes = EXCLUDED.notes, rating = EXCLUDED.rating, sensitive = EXCLUDED.sensitive
      WHERE EXISTS (SELECT 1 FROM trippath.days d WHERE d.id = trippath.stops.day_id AND d.trip_id = ${id})
  `)
  if (savedStops.rowCount !== days.reduce((count, day) => count + day.stops.length, 0)) {
    throw new ConflictException('Stop IDs are already in use')
  }

  await db.execute(sql`
    DELETE FROM trippath.stops s USING trippath.days d
    WHERE s.day_id = d.id AND d.trip_id = ${id}
      AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements_text(${stopIds}::jsonb) keep WHERE keep.value::uuid = s.id)
  `)
  await db.execute(sql`
    DELETE FROM trippath.days d WHERE d.trip_id = ${id}
      AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements_text(${dayIds}::jsonb) keep WHERE keep.value::uuid = d.id)
  `)
}

async function lockTravel(db: Transaction, id: string, user: string) {
  const { rows: [trip] } = await db.execute<{ publication: string }>(sql`
    SELECT publication FROM trippath.trips WHERE id = ${id} AND author_id = ${user} FOR UPDATE
  `)
  if (!trip) throw new NotFoundException()
  if (trip.publication !== 'draft') throw new ConflictException('Open this route as a draft before recording a trip')
}

async function progress(db: Connection, id: string): Promise<TripProgress> {
  const { rows } = await db.execute<{ dayId: string; completed: boolean; stopId: string | null; visitStatus: VisitStatus | null }>(sql`
    SELECT d.id AS "dayId", d.completed, s.id AS "stopId", s.visit_status AS "visitStatus"
    FROM trippath.days d LEFT JOIN trippath.stops s ON s.day_id = d.id WHERE d.trip_id = ${id}
  `)
  const result: TripProgress = { days: {}, stops: {} }
  for (const row of rows) {
    result.days[row.dayId] = row.completed
    if (row.stopId && row.visitStatus) result.stops[row.stopId] = row.visitStatus
  }
  return result
}

@Injectable()
export class Trips {
  constructor(@Inject(Database) private readonly database: Database) {}

  async list(input: z.infer<typeof listSchema>, savedFor?: string): Promise<CursorPage<TripSummary>> {
    let cursor: unknown
    if (input.cursor) {
      try { cursor = JSON.parse(Buffer.from(input.cursor, 'base64url').toString()) }
      catch { cursor = null }
    }
    const point = input.cursor ? parse(cursorSchema, cursor) : null
    const { rows } = await this.database.db.execute<PublicRow>(sql`
      SELECT ${publicFields(input.locale)}
      FROM trippath.trips t LEFT JOIN trippath.profiles p ON p.id = t.author_id
      WHERE ${publiclyVisible}
        ${savedFor ? sql`AND EXISTS (
          SELECT 1 FROM trippath.saved_trips s WHERE s.trip_id = t.id AND s.user_id = ${savedFor}
        )` : sql``}
        ${input.country ? sql`AND t.country_key = ${input.country}` : sql``}
        ${input.city ? sql`AND t.city_key = ${input.city}` : sql``}
        ${input.author ? sql`AND p.username = ${input.author}` : sql``}
        ${input.q ? sql`AND t.search_words @@ websearch_to_tsquery('simple', ${input.q})` : sql``}
        ${input.experience ? sql`AND t.experience = ${input.experience}` : sql``}
        ${point ? sql`AND (t.published_at, t.id) < (${point[0]}::timestamptz, ${point[1]}::uuid)` : sql``}
      ORDER BY t.published_at DESC, t.id DESC LIMIT ${input.limit + 1}
    `)
    const page = rows.slice(0, input.limit)
    const last = page.at(-1)
    return {
      items: page.map(summary),
      nextCursor: last && rows.length > input.limit
        ? Buffer.from(JSON.stringify([last.publishedAt, last.id])).toString('base64url')
        : null,
    }
  }

  async publicTrip(id: string, locale: RouteLocale): Promise<PublicTrip> {
    return this.database.db.transaction(async tx => {
      const { rows: [row] } = await tx.execute<PublicRow>(sql`
        SELECT ${publicFields(locale)} FROM trippath.trips t LEFT JOIN trippath.profiles p ON p.id = t.author_id
        WHERE t.id = ${id} AND ${publiclyVisible}
      `)
      if (!row) throw new NotFoundException()
      const { rows: [source] } = await tx.execute<{ id: string; title: string; display_name: string | null }>(sql`
        SELECT t.id, t.title, p.display_name
        FROM trippath.trips child JOIN trippath.trips t ON t.id = child.parent_id
        LEFT JOIN trippath.profiles p ON p.id = t.author_id WHERE child.id = ${id} AND ${publiclyVisible}
      `)
      return {
        ...summary(row), description: row.description, startDate: row.startDate, endDate: row.endDate,
        days: await itinerary(tx, id, true, locale), expenses: await expenses(tx, id, true),
        source: source ? { slug: tripSlug(source.title, source.id), author: source.display_name } : null,
      }
    }, { isolationLevel: 'repeatable read', accessMode: 'read only' })
  }

  async myTrips(user: string) {
    const { rows } = await this.database.db.execute<Pick<OwnedTrip, 'id' | 'title' | 'city' | 'publication' | 'visibility'> & Record<string, unknown>>(sql`
      SELECT id, title, city, publication, visibility FROM trippath.trips
      WHERE author_id = ${user} ORDER BY updated_at DESC LIMIT 100
    `)
    return rows.map(row => ({ ...row, slug: tripSlug(row.title, row.id) }))
  }

  async draft(user: string) {
    const { rows: [row] } = await this.database.db.execute<{ id: string }>(sql`
      INSERT INTO trippath.trips(author_id) SELECT id FROM trippath.profiles WHERE id = ${user} RETURNING id
    `)
    if (!row) throw new ConflictException('Create your profile first')
    return row
  }

  async ownTrip(user: string, id: string): Promise<OwnedTrip> {
    return this.database.db.transaction(async tx => {
      const { rows: [row] } = await tx.execute<OwnedRow>(sql`
        SELECT ${ownedColumns} FROM trippath.trips WHERE id = ${id} AND author_id = ${user}
      `)
      if (!row) throw new NotFoundException()
      return { ...row, slug: tripSlug(row.title, row.id), days: await itinerary(tx, id, false), expenses: await expenses(tx, id) }
    }, { isolationLevel: 'repeatable read', accessMode: 'read only' })
  }

  async travelProgress(user: string, id: string) {
    return this.database.db.transaction(async tx => {
      const owned = await tx.execute(sql`SELECT 1 FROM trippath.trips WHERE id = ${id} AND author_id = ${user}`)
      if (!owned.rowCount) throw new NotFoundException()
      return progress(tx, id)
    }, { isolationLevel: 'repeatable read', accessMode: 'read only' })
  }

  async updateVisit(user: string, id: string, stopId: string, status: VisitStatus) {
    return this.database.db.transaction(async tx => {
      await lockTravel(tx, id, user)
      const { rows: [stop] } = await tx.execute<{ day_id: string; visit_status: VisitStatus }>(sql`
        SELECT s.day_id, s.visit_status FROM trippath.stops s
        JOIN trippath.days d ON d.id = s.day_id WHERE d.trip_id = ${id} AND s.id = ${stopId}
      `)
      if (!stop) throw new NotFoundException()
      if (stop.visit_status !== status) {
        await tx.execute(sql`UPDATE trippath.stops SET visit_status = ${status} WHERE id = ${stopId}`)
        if (status === 'pending') await tx.execute(sql`UPDATE trippath.days SET completed = false WHERE id = ${stop.day_id}`)
        await tx.execute(sql`
          UPDATE trippath.trips SET experience = CASE WHEN experience = 'planned' AND ${status} <> 'pending' THEN 'in_progress' ELSE experience END,
            updated_at = now(), version = version + 1 WHERE id = ${id}
        `)
      }
      return progress(tx, id)
    })
  }

  async completeDay(user: string, id: string, dayId: string) {
    return this.database.db.transaction(async tx => {
      await lockTravel(tx, id, user)
      const { rows: [row] } = await tx.execute<{ canComplete: boolean }>(sql`
        SELECT (EXISTS (SELECT 1 FROM trippath.stops s WHERE s.day_id = d.id)
          AND NOT EXISTS (SELECT 1 FROM trippath.stops s WHERE s.day_id = d.id AND s.visit_status = 'pending')) AS "canComplete"
        FROM trippath.days d WHERE d.trip_id = ${id} AND d.id = ${dayId}
      `)
      if (!row) throw new NotFoundException()
      if (!row.canComplete) throw new ConflictException('Visit or skip all stops in this day first')
      await tx.execute(sql`UPDATE trippath.days SET completed = true WHERE id = ${dayId}`)
      return progress(tx, id)
    })
  }

  async completeTrip(user: string, id: string) {
    return this.database.db.transaction(async tx => {
      await lockTravel(tx, id, user)
      const { rows: [row] } = await tx.execute<{ ready: boolean }>(sql`
        SELECT EXISTS (
          SELECT 1 FROM trippath.days d JOIN trippath.stops s ON s.day_id = d.id
          WHERE d.trip_id = ${id} AND s.visit_status = 'visited'
        ) AND NOT EXISTS (
          SELECT 1 FROM trippath.days d WHERE d.trip_id = ${id} AND NOT d.completed
            AND EXISTS (SELECT 1 FROM trippath.stops s WHERE s.day_id = d.id)
        ) AS ready
      `)
      if (!row.ready) throw new ConflictException('Complete each day and record at least one visited stop')
      await tx.execute(sql`
        UPDATE trippath.trips SET experience = 'completed', updated_at = now(), version = version + 1
        WHERE id = ${id} AND experience <> 'completed'
      `)
      return { id }
    })
  }

  async saveDraft(user: string, id: string, input: TripDraft) {
    return this.database.db.transaction(async tx => {
      const { rows: [row] } = await tx.execute<{ version: number; publication: string }>(sql`
        SELECT version, publication FROM trippath.trips WHERE author_id = ${user} AND id = ${id} FOR UPDATE
      `)
      if (!row) throw new NotFoundException()
      if (row.version !== input.version || row.publication !== 'draft') {
        throw new ConflictException('This route has changed. Reload before editing.')
      }

      await tx.execute(sql`
        UPDATE trippath.trips SET title = ${input.title}, description = ${input.description},
          country = ${input.country}, city = ${input.city},
          country_key = ${slugify(input.country)}, city_key = ${slugify(input.city)},
          start_date = ${input.startDate}, end_date = ${input.endDate},
          experience = ${input.experience}, visibility = ${input.visibility}, travelers = ${input.travelers},
          currency = ${input.currency}, share_expenses = ${input.shareExpenses},
          expenses_complete = ${input.expensesComplete}, version = version + 1, updated_at = now() WHERE id = ${id}
      `)
      await writeItinerary(tx, id, input.days)
      await tx.execute(sql`
        UPDATE trippath.days d SET completed = false WHERE d.trip_id = ${id} AND d.completed
          AND (NOT EXISTS (SELECT 1 FROM trippath.stops s WHERE s.day_id = d.id)
            OR EXISTS (SELECT 1 FROM trippath.stops s WHERE s.day_id = d.id AND s.visit_status = 'pending'))
      `)
      await tx.execute(sql`DELETE FROM trippath.expenses WHERE trip_id = ${id}`)
      await tx.execute(sql`
        INSERT INTO trippath.expenses(trip_id, position, category, amount_minor)
        SELECT ${id}, position, value->>'category', (value->>'amountMinor')::integer
        FROM jsonb_array_elements(${JSON.stringify(input.expenses)}::jsonb) WITH ORDINALITY AS expense(value, position)
      `)
      return { version: row.version + 1 }
    })
  }

  async publish(user: string, id: string, version: number) {
    return this.database.db.transaction(async tx => {
      const { rows: [row] } = await tx.execute<OwnedRow>(sql`
        SELECT ${ownedColumns} FROM trippath.trips WHERE id = ${id} AND author_id = ${user} FOR UPDATE
      `)
      if (!row) throw new NotFoundException()
      if (row.version !== version || row.publication !== 'draft') throw new ConflictException('Reload before publishing')
      parse(publishSchema, { ...row, days: await itinerary(tx, id, false), expenses: await expenses(tx, id) })
      await tx.execute(sql`
        UPDATE trippath.trips SET publication = 'published', published_at = now(),
          updated_at = now(), version = version + 1 WHERE id = ${id}
      `)
      return { slug: tripSlug(row.title, id) }
    })
  }

  async unpublish(user: string, id: string) {
    const result = await this.database.db.execute(sql`
      UPDATE trippath.trips SET publication = 'draft', published_at = NULL, updated_at = now(), version = version + 1
      WHERE id = ${id} AND author_id = ${user} AND publication = 'published'
    `)
    if (!result.rowCount) throw new NotFoundException()
    return { id }
  }

  async delete(user: string, id: string) {
    const result = await this.database.db.execute(sql`DELETE FROM trippath.trips WHERE id = ${id} AND author_id = ${user}`)
    if (!result.rowCount) throw new NotFoundException()
    return { id }
  }

  async remix(user: string, sourceId: string, locale: RouteLocale) {
    return this.database.db.transaction(async tx => {
      const { rows: [source] } = await tx.execute<{
        title: string; city: string; country: string; currency: string; description: string; guide: boolean
      }>(sql`
        SELECT ${localized(locale, sql`t.title`, sql`t.content_tr->>'title'`)} AS title,
          t.country, t.city, t.currency, t.guide_key IS NOT NULL AS guide,
          ${localized(locale, sql`t.description`, sql`t.content_tr->>'description'`)} AS description
        FROM trippath.trips t WHERE t.id = ${sourceId} AND ${published}
          AND (t.guide_key IS NOT NULL OR EXISTS (
            SELECT 1 FROM trippath.profiles p WHERE p.id = t.author_id AND p.visibility = 'public' FOR SHARE
          ))
        FOR SHARE OF t
      `)
      if (!source) throw new NotFoundException()
      const { rows: [trip] } = await tx.execute<{ id: string }>(sql`
        INSERT INTO trippath.trips(author_id, parent_id, title, country, city, currency, country_key, city_key, description)
        SELECT id, ${sourceId}, ${source.title}, ${source.country}, ${source.city}, ${source.currency},
          ${slugify(source.country)}, ${slugify(source.city)}, ${source.guide ? source.description : ''}
        FROM trippath.profiles WHERE id = ${user} RETURNING id
      `)
      if (!trip) throw new ConflictException('Create your profile first')
      const copied = (await itinerary(tx, sourceId, true, locale)).map(day => ({
        id: randomUUID(),
        title: source.guide ? day.title : '',
        stops: day.stops.map(stop => ({
          ...stop, id: randomUUID(), time: source.guide ? stop.time : null, notes: source.guide ? stop.notes : '', rating: null,
        })),
      }))
      await writeItinerary(tx, trip.id, copied)
      return trip
    })
  }

  async publicProfile(username: string): Promise<PublicProfile> {
    const { rows: [row] } = await this.database.db.execute<PublicProfile & Record<string, unknown>>(sql`
      SELECT p.username, p.display_name AS "displayName",
        count(t.id) FILTER (WHERE t.experience = 'completed')::int AS "completedTrips",
        count(DISTINCT t.country_key) FILTER (WHERE t.experience = 'completed')::int AS "visitedCountries",
        count(DISTINCT (t.country_key, t.city_key)) FILTER (WHERE t.experience = 'completed')::int AS "visitedCities",
        coalesce(sum((SELECT count(*) FROM trippath.days d WHERE d.trip_id = t.id AND EXISTS (
          SELECT 1 FROM trippath.stops s WHERE s.day_id = d.id AND ${shareableStop}
        ))), 0)::int AS "publishedDays"
      FROM trippath.profiles p LEFT JOIN trippath.trips t
        ON t.author_id = p.id AND t.publication = 'published' AND t.visibility = 'public'
      WHERE p.username = ${username} AND p.visibility = 'public'
      GROUP BY p.id
    `)
    if (!row) throw new NotFoundException()
    return row
  }

  async destinations() {
    const { rows } = await this.database.db.execute<Destination & Record<string, unknown>>(sql`
      SELECT t.country_key AS key, min(t.country) AS name, count(*)::int AS "routeCount"
      FROM trippath.trips t LEFT JOIN trippath.profiles p ON p.id = t.author_id
      WHERE ${publiclyVisible} AND t.country_key <> ''
      GROUP BY t.country_key ORDER BY count(*) DESC, t.country_key LIMIT 250
    `)
    return rows
  }

  async destination(countryKey: string, cityKey?: string): Promise<DestinationDetail> {
    const { rows } = await this.database.db.execute<Destination & { countryName: string } & Record<string, unknown>>(sql`
      SELECT t.city_key AS key, min(t.city) AS name, min(t.country) AS "countryName", count(*)::int AS "routeCount"
      FROM trippath.trips t LEFT JOIN trippath.profiles p ON p.id = t.author_id
      WHERE ${publiclyVisible} AND t.country_key = ${countryKey}
      GROUP BY t.city_key ORDER BY count(*) DESC, t.city_key
    `)
    if (!rows.length) throw new NotFoundException()
    const cities = rows.map(({ key, name, routeCount }) => ({ key, name, routeCount }))
    const city = cityKey ? cities.find(item => item.key === cityKey) ?? null : null
    if (cityKey && !city) throw new NotFoundException()
    return {
      country: { key: countryKey, name: rows[0].countryName, routeCount: rows.reduce((count, row) => count + row.routeCount, 0) },
      city,
      cities,
    }
  }

  async isSaved(user: string, id: string) {
    const { rows: [row] } = await this.database.db.execute<{ saved: boolean }>(sql`
      SELECT EXISTS (SELECT 1 FROM trippath.saved_trips WHERE user_id = ${user} AND trip_id = ${id}) AS saved
    `)
    return row
  }

  async setSaved(user: string, id: string, saved: boolean) {
    if (saved) {
      const result = await this.database.db.execute(sql`
        INSERT INTO trippath.saved_trips(user_id, trip_id)
        SELECT reader.id, t.id FROM trippath.trips t LEFT JOIN trippath.profiles p ON p.id = t.author_id
        JOIN trippath.profiles reader ON reader.id = ${user}
        WHERE t.id = ${id} AND ${publiclyVisible}
        ON CONFLICT (user_id, trip_id) DO UPDATE SET trip_id = EXCLUDED.trip_id
      `)
      if (!result.rowCount) throw new NotFoundException()
    } else {
      await this.database.db.execute(sql`DELETE FROM trippath.saved_trips WHERE user_id = ${user} AND trip_id = ${id}`)
    }
    return { saved }
  }

  async getProfile(user: string) {
    const { rows: [row] } = await this.database.db.execute<Profile & Record<string, unknown>>(sql`
      SELECT username, display_name AS "displayName", visibility FROM trippath.profiles WHERE id = ${user}
    `)
    if (!row) throw new NotFoundException()
    return row
  }

  async updateProfile(user: string, profile: Profile) {
    try {
      await this.database.db.execute(sql`
        INSERT INTO trippath.profiles(id, username, display_name, visibility)
        VALUES (${user}, ${profile.username}, ${profile.displayName}, ${profile.visibility})
        ON CONFLICT (id) DO UPDATE SET username = EXCLUDED.username, display_name = EXCLUDED.display_name,
          visibility = EXCLUDED.visibility
      `)
    } catch (error) {
      const cause = error instanceof Error ? error.cause : null
      if (cause && typeof cause === 'object' && 'code' in cause && cause.code === '23505') {
        throw new ConflictException('That username is already taken')
      }
      throw error
    }
    return profile
  }
}
