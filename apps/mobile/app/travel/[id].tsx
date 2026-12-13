import { useState } from 'react'
import { Linking, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@trippath/api-client'
import type { OwnedTrip, TripProgress, VisitStatus } from '@trippath/types'
import { Body, Button, Heading, Loading, Panel, Screen, SignInPrompt, styles } from '../../components/ui'
import { useMobile } from '../../lib/provider'
import { connectionFailed, member } from '../../lib/data'
import { cacheTravel, cachedTravel, type TravelSnapshot } from '../../lib/offline'

async function itinerary(user: string, id: string) {
  try {
    const [trip, progress] = await Promise.all([
      member<OwnedTrip>('/me/trips/' + id),
      member<TripProgress>('/me/trips/' + id + '/progress'),
    ])
    const snapshot: TravelSnapshot = {
      id: trip.id, title: trip.title, experience: trip.experience, publication: trip.publication, startDate: trip.startDate,
      days: trip.days.map(day => ({ ...day, stops: day.stops.map(stop => ({ ...stop, notes: '', rating: null })) })),
      progress,
    }
    await cacheTravel(user, snapshot).catch(() => {})
    return { trip: snapshot, offline: false }
  } catch (error) {
    if (!connectionFailed(error)) throw error
    const trip = await cachedTravel(user, id)
    if (!trip) throw error
    return { trip, offline: true }
  }
}

function activeDay(trip: TravelSnapshot) {
  if (trip.startDate) {
    const now = new Date()
    const localDate = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
    const offset = Math.floor((localDate - Date.parse(trip.startDate)) / 86_400_000)
    if (offset >= 0 && offset < trip.days.length) return trip.days[offset]
  }
  return trip.days.find(day => day.stops.length && !trip.progress.days[day.id])
}

export default function Travel() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { copy, text, session, initializing } = useMobile()
  const cache = useQueryClient()
  const user = session?.user.id ?? ''
  const key = ['member', user, 'travel', id]
  const result = useQuery({ queryKey: key, enabled: Boolean(user), queryFn: () => itinerary(user, id) })
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const base = '/me/trips/' + id

  async function mutate(task: () => Promise<unknown>) {
    setBusy(true)
    setMessage('')
    try {
      await task()
      const updated = await itinerary(user, id)
      cache.setQueryData(key, updated)
      void cache.invalidateQueries({ queryKey: ['member', user, 'draft', id] })
      void cache.invalidateQueries({ queryKey: ['member', user, 'trips'] })
    } catch (error) {
      setMessage(error instanceof ApiError && error.status === 409
        ? copy('Finish the remaining stops and days before completing the trip.', 'Geziyi tamamlamak için kalan durakları ve günleri bitir.')
        : copy('Couldn’t record the change. Reconnect and try again.', 'Değişiklik kaydedilemedi. Bağlanıp tekrar dene.'))
    } finally {
      setBusy(false)
    }
  }

  function visit(stopId: string, status: VisitStatus) {
    void mutate(() => member(base + '/progress', { method: 'PATCH', body: JSON.stringify({ stopId, status }) }))
  }

  if (initializing || (session && result.isPending)) return <Screen back><Loading /></Screen>
  if (!session) return <Screen back><SignInPrompt detail={copy('Sign in to use your itinerary while traveling.', 'Seyahatte gezi planını kullanmak için giriş yap.')} /></Screen>
  if (!result.data) return <Screen back>
    <Body error>{copy('Open this itinerary while connected to store it for later.', 'Daha sonra kullanmak için bu planı internet bağlantısıyla aç.')}</Body>
    <Button label={text.retry} onPress={() => void result.refetch()} />
  </Screen>

  const { trip, offline } = result.data
  const editable = !offline && trip.publication === 'draft'
  const today = activeDay(trip)
  const next = today?.stops.find(stop => (trip.progress.stops[stop.id] ?? 'pending') === 'pending')
    ?? trip.days.flatMap(day => day.stops).find(stop => (trip.progress.stops[stop.id] ?? 'pending') === 'pending')
  const statuses = { pending: copy('Upcoming', 'Sırada'), visited: copy('Visited', 'Ziyaret edildi'), skipped: copy('Skipped', 'Atlandı') }
  return <Screen back title={copy('Travel mode', 'Seyahat modu')} subtitle={trip.title}>
    {offline && <Panel><Body>{copy('Offline itinerary. Reconnect to record progress.', 'Çevrimdışı gezi planı. İlerlemeyi kaydetmek için bağlan.')}</Body>
      <Button label={text.retry} kind="outline" onPress={() => void result.refetch()} /></Panel>}
    {next && <Panel><Heading>{copy('Next stop', 'Sıradaki durak')}</Heading><Body>{next.name}{next.time && ' · ' + next.time}</Body></Panel>}
    <Body>{text[trip.experience]}</Body>
    {trip.days.map((day, index) => <Panel key={day.id}>
      <Heading>{text.day} {index + 1}{day.title && ' · ' + day.title}</Heading>
      {day.id === today?.id && <Body>{copy('Current itinerary', 'Güncel plan')}</Body>}
      {trip.progress.days[day.id] && <Body>{copy('Day completed', 'Gün tamamlandı')}</Body>}
      {day.stops.map(stop => {
        const state = trip.progress.stops[stop.id] ?? 'pending'
        return <View key={stop.id} style={styles.section}>
          <Heading>{stop.name || copy('Unnamed stop', 'Adsız durak')}</Heading>
          <Body>{stop.time ? stop.time + ' · ' : ''}{statuses[state]}</Body>
          <View style={styles.row}>
            {editable && state === 'pending' && <>
              <Button label={copy('Mark visited', 'Ziyaret edildi')} icon="checkmark" kind="outline" disabled={busy} onPress={() => visit(stop.id, 'visited')} />
              <Button label={copy('Skip', 'Atla')} kind="plain" disabled={busy} onPress={() => visit(stop.id, 'skipped')} />
            </>}
            {editable && state !== 'pending' && <Button label={copy('Undo', 'Geri al')} kind="plain" disabled={busy} onPress={() => visit(stop.id, 'pending')} />}
            {stop.coordinates && <Button label={copy('Directions', 'Yol tarifi')} icon="navigate-outline" kind="plain" onPress={() => {
              const coordinate = stop.coordinates
              if (coordinate) void Linking.openURL('https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(coordinate.latitude + ',' + coordinate.longitude))
                .catch(() => setMessage(copy('Couldn’t open directions.', 'Yol tarifi açılamadı.')))
            }} />}
          </View>
        </View>
      })}
      {editable && !trip.progress.days[day.id] && day.stops.length > 0 && day.stops.every(stop => trip.progress.stops[stop.id] !== 'pending') &&
        <Button label={copy('Complete day', 'Günü tamamla')} kind="outline" disabled={busy}
          onPress={() => void mutate(() => member(base + '/days/' + day.id + '/complete', { method: 'POST' }))} />}
    </Panel>)}
    {editable && <View style={styles.row}>
      <Button label={copy('Add stop or review', 'Durak veya yorum ekle')} kind="outline"
        onPress={() => router.push({ pathname: '/draft/[id]', params: { id, step: '1' } })} />
      <Button label={copy('Add expense', 'Harcama ekle')} kind="outline"
        onPress={() => router.push({ pathname: '/draft/[id]', params: { id, step: '2' } })} />
    </View>}
    {editable && trip.experience !== 'completed' && trip.days.some(day => day.stops.some(stop => trip.progress.stops[stop.id] === 'visited'))
      && trip.days.every(day => !day.stops.length || trip.progress.days[day.id]) &&
      <Button label={copy('Complete trip', 'Geziyi tamamla')} disabled={busy}
        onPress={() => void mutate(() => member(base + '/complete', { method: 'POST' }))} />}
    {message !== '' && <Body error>{message}</Body>}
  </Screen>
}
