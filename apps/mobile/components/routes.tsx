import { Pressable, Text, View } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import { router } from 'expo-router'
import { brand } from '@trippath/config'
import type { TripSummary } from '@trippath/types'
import { useMobile } from '../lib/provider'
import { Body, Button, Heading, Loading, Panel, styles, usePalette } from './ui'

export function routeMoney(minor: number, currency: string, locale: string) {
  const format = new Intl.NumberFormat(locale, { style: 'currency', currency })
  return format.format(minor / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2))
}

export function RouteCards({ trips, loading, failed, retry, more, fetching }: {
  trips: TripSummary[]
  loading?: boolean
  failed?: boolean
  retry?: () => void
  more?: () => void
  fetching?: boolean
}) {
  const { text, copy, locale } = useMobile()
  const theme = usePalette()
  if (loading) return <Loading />
  if (!trips.length) return <Panel>
    <Body>{failed ? text.unavailable : text.empty}</Body>
    {failed && retry && <Button label={text.retry} onPress={retry} kind="outline" />}
  </Panel>
  return <View style={styles.section}>
    {trips.map(trip => <Pressable key={trip.id} onPress={() => router.push({ pathname: '/trip/[slug]', params: { slug: trip.slug } })}
      accessibilityRole="link" style={({ pressed }) => ({ opacity: pressed ? .7 : 1 })}>
      <Panel>
        <View style={{ ...styles.row, justifyContent: 'space-between' }}>
          <Text style={{ color: theme.primary, fontWeight: '700', flexShrink: 1 }}>{trip.city}, {trip.country}</Text>
          <Ionicons name="arrow-up-outline" color={theme.primary} size={19} />
        </View>
        <Heading>{trip.title}</Heading><Body>{trip.author?.displayName ?? brand.name + ' · ' + text.guide} · {text[trip.experience]}</Body>
        <Body>{trip.dayCount} {copy(trip.dayCount === 1 ? 'day' : 'days', 'gün')} · {trip.stopCount} {copy(trip.stopCount === 1 ? 'stop' : 'stops', 'durak')}
          {trip.budget ? ' · ' + routeMoney(trip.budget.perPersonMinor, trip.budget.currency, locale) + ' ' + copy('per person', 'kişi başı') : ''}</Body>
      </Panel>
    </Pressable>)}
    {failed && <Body error>{text.unavailable}</Body>}
    {more && <Button label={copy('Load more', 'Daha fazla')} onPress={more} kind="outline" disabled={fetching} />}
  </View>
}
