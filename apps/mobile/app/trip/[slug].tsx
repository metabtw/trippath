import { useState } from 'react'
import { Linking, Share, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, readTrip } from '@trippath/api-client'
import { brand } from '@trippath/config'
import { categoryLabel } from '@trippath/localization'
import { apiUrl, siteUrl } from '../../lib/environment'
import { member } from '../../lib/data'
import { useMobile } from '../../lib/provider'
import { routeMoney } from '../../components/routes'
import { Body, Button, Heading, Loading, Panel, Screen, styles } from '../../components/ui'

export default function Trip() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const { locale, copy, text, session } = useMobile()
  const cache = useQueryClient()
  const trip = useQuery({ queryKey: ['public', 'trip', slug, locale], queryFn: ({ signal }) => readTrip(apiUrl, slug, signal, locale) })
  const savedKey = ['member', session?.user.id, 'saved-status', trip.data?.id]
  const saved = useQuery({
    queryKey: savedKey, enabled: Boolean(session && trip.data),
    queryFn: () => member<{ saved: boolean }>('/me/saved/' + trip.data?.id),
  })
  const [status, setStatus] = useState<string | null>(null)
  const [needsProfile, setNeedsProfile] = useState(false)
  const [busy, setBusy] = useState(false)

  async function action(type: 'save' | 'remix') {
    if (!session) {
      router.push('/sign-in')
      return
    }
    if (!trip.data) return
    setStatus(null)
    setNeedsProfile(false)
    setBusy(true)
    try {
      if (type === 'remix') {
        const remix = await member<{ id: string }>('/trips/' + trip.data.id + '/remix?locale=' + locale, { method: 'POST' })
        void cache.invalidateQueries({ queryKey: ['member', session.user.id, 'trips'] })
        router.push({ pathname: '/draft/[id]', params: { id: remix.id } })
      } else {
        const next = await member<{ saved: boolean }>('/me/saved/' + trip.data.id, { method: saved.data?.saved ? 'DELETE' : 'PUT' })
        cache.setQueryData(savedKey, next)
        void cache.invalidateQueries({ queryKey: ['member', session.user.id, 'saved'] })
      }
    } catch (error) {
      if (error instanceof ApiError && (error.status === 409 || (type === 'save' && error.status === 404))) {
        setNeedsProfile(true)
        setStatus(copy('Set up your profile to continue.', 'Devam etmek için profilini oluştur.'))
      } else setStatus(copy('Couldn’t finish that action. Try again.', 'İşlem tamamlanamadı. Tekrar dene.'))
    } finally {
      setBusy(false)
    }
  }

  function navigate(latitude: number, longitude: number) {
    void Linking.openURL('https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(latitude + ',' + longitude))
      .catch(() => setStatus(copy('Couldn’t open directions.', 'Yol tarifi açılamadı.')))
  }

  if (trip.isPending) return <Screen back><Loading /></Screen>
  if (trip.isError) return <Screen back title={trip.error instanceof ApiError && trip.error.status === 404 ? text.empty : text.unavailable}>
    <Button label={text.retry} onPress={() => void trip.refetch()} kind="outline" />
  </Screen>

  const data = trip.data
  return <Screen back title={data.title} subtitle={data.city + ', ' + data.country}>
    <Body>{data.author?.displayName ?? brand.name + ' · ' + text.guide} · {text[data.experience]}</Body>
    {data.description && <Body>{data.description}</Body>}
    {data.source && <Button kind="plain" icon="git-branch-outline" label={copy('Original route by ', 'Kaynak rota · ') + (data.source.author ?? brand.name)}
      onPress={() => router.push({ pathname: '/trip/[slug]', params: { slug: data.source?.slug ?? '' } })} />}
    <View style={styles.row}>
      <Button label={text.remix} icon="git-branch-outline" onPress={() => void action('remix')} disabled={busy} />
      <Button label={saved.data?.saved ? text.unsave : text.save} icon="bookmark-outline" kind="outline" onPress={() => void action('save')} disabled={busy} />
      <Button label={copy('Share', 'Paylaş')} icon="share-outline" kind="outline" onPress={() => {
        void Share.share({ message: data.title + '\n' + siteUrl + '/trip/' + encodeURIComponent(data.slug) })
          .catch(() => setStatus(copy('Couldn’t open sharing.', 'Paylaşım açılamadı.')))
      }} />
    </View>
    {status && <Body error>{status}</Body>}
    {needsProfile && <Button label={copy('Open profile', 'Profili aç')} onPress={() => router.push('/profile')} kind="outline" />}
    {!!data.budget && <Panel>
      <Heading>{copy('Trip expenses', 'Gezi harcamaları')}</Heading>
      <Body>{routeMoney(data.budget.totalMinor, data.budget.currency, locale)} {copy('total', 'toplam')} ·
        {' '}{routeMoney(data.budget.perPersonMinor, data.budget.currency, locale)} {copy('per person', 'kişi başı')}</Body>
      {!data.budget.complete && <Body>{copy('Partial total based on shared expenses.', 'Paylaşılan harcamalara göre kısmi toplam.')}</Body>}
    </Panel>}
    <Heading>{text.timeline}</Heading>
    {!data.author && <Body>{text.suggestedTimes}</Body>}
    {data.days.map((day, index) => <Panel key={day.id}>
      <Heading>{text.day} {index + 1}{day.title ? ' · ' + day.title : ''}</Heading>
      {day.stops.map(stop => <View key={stop.id} style={styles.section}>
        <Heading>{stop.name}</Heading>
        <Body>{[stop.time, categoryLabel(stop.category, locale), stop.rating === null ? null : stop.rating + '/10'].filter(Boolean).join(' · ')}</Body>
        {stop.notes && <Body>{stop.notes}</Body>}
        {stop.coordinates && <Button label={copy('Directions', 'Yol tarifi')} icon="navigate-outline" kind="plain"
          onPress={() => { if (stop.coordinates) navigate(stop.coordinates.latitude, stop.coordinates.longitude) }} />}
      </View>)}
    </Panel>)}
  </Screen>
}
