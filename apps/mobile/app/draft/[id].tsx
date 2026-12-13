import { useState } from 'react'
import { Alert, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { OwnedTrip } from '@trippath/types'
import { canShareStop, publishSchema } from '@trippath/validation'
import { DraftBasics, DraftDays, DraftExpenses } from '../../components/draft-fields'
import { Body, Button, Heading, Loading, Panel, Screen, SignInPrompt, styles } from '../../components/ui'
import { member, profile } from '../../lib/data'
import { loadDraft, useDraftStore } from '../../lib/drafts'
import { cacheDraft } from '../../lib/offline'
import { useMobile } from '../../lib/provider'

type Loaded = Awaited<ReturnType<typeof loadDraft>>

function Editor({ owned, user, initialStep, onReload }: {
  owned: Loaded
  user: string
  initialStep: number
  onReload: (trip: OwnedTrip) => void
}) {
  const { copy, text } = useMobile()
  const cache = useQueryClient()
  const { trip, status, change, flush } = useDraftStore(user, owned)
  const [step, setStep] = useState(initialStep)
  const [publishing, setPublishing] = useState(false)
  const [message, setMessage] = useState('')
  const notes = {
    saved: copy('Draft synced', 'Taslak eşitlendi'),
    waiting: copy('Saving changes…', 'Değişiklikler kaydediliyor…'),
    device: copy('Draft stored on this device. Retry when connected.', 'Taslak bu cihazda kayıtlı. Bağlantı olduğunda tekrar dene.'),
    invalid: copy('Check date, time, rating, and currency formats.', 'Tarih, saat, puan ve para birimi biçimlerini kontrol et.'),
    conflict: copy('The server has a newer version of this draft.', 'Sunucuda bu taslağın daha yeni bir sürümü var.'),
    error: copy('Your changes couldn’t be stored. Try again.', 'Değişiklikler kaydedilemedi. Tekrar dene.'),
  }
  const steps = [copy('Trip info', 'Gezi bilgisi'), copy('Itinerary', 'Duraklar'), copy('Expenses', 'Harcamalar'), copy('Publish', 'Yayınla')]

  async function publish() {
    if (!publishSchema.safeParse(trip).success) {
      setMessage(copy('Add a trip name, destination, and a visible stop. Give every stop a name.', 'Rota adı, destinasyon ve görünür bir durak ekle. Her durağa bir ad ver.'))
      return
    }
    setPublishing(true)
    setMessage('')
    try {
      const version = await flush()
      if (version === null) return
      const traveler = await profile()
      const result = await member<{ slug: string }>('/me/trips/' + trip.id + '/publish', { method: 'POST', body: JSON.stringify({ version }) })
      await cacheDraft(user, { trip: { ...trip, publication: 'published', slug: result.slug, version: version + 1 }, dirty: false }).catch(() => {})
      void cache.invalidateQueries({ queryKey: ['member', user, 'trips'] })
      void cache.invalidateQueries({ queryKey: ['member', user, 'draft', trip.id] })
      void cache.invalidateQueries({ queryKey: ['public', 'trips'] })
      if (trip.visibility === 'public' && traveler?.visibility === 'public') {
        router.replace({ pathname: '/trip/[slug]', params: { slug: result.slug } })
      } else router.replace('/create')
    } catch {
      setMessage(copy('We couldn’t publish this route. Try again.', 'Rota yayınlanamadı. Tekrar dene.'))
    } finally {
      setPublishing(false)
    }
  }

  function reload() {
    Alert.alert(copy('Use the server version?', 'Sunucu sürümü kullanılsın mı?'),
      copy('This discards the unsynced edits stored on this device.', 'Bu cihazda eşitlenmemiş değişiklikler silinecek.'), [
        { text: copy('Cancel', 'Vazgeç'), style: 'cancel' },
        { text: copy('Reload draft', 'Taslağı yükle'), style: 'destructive', onPress: () => {
          void member<OwnedTrip>('/me/trips/' + trip.id).then(async remote => {
            await cacheDraft(user, { trip: remote, dirty: false })
            onReload(remote)
          }).catch(() => setMessage(copy('Couldn’t load the server version.', 'Sunucu sürümü yüklenemedi.')))
        } },
      ])
  }

  return <Screen back title={trip.title || copy('Untitled trip', 'Adsız rota')}>
    <Body error={status === 'conflict' || status === 'error'}>{notes[status]}</Body>
    {(status === 'device' || status === 'error' || status === 'waiting') && <Button label={copy('Save now', 'Şimdi kaydet')} kind="plain" onPress={() => void flush()} />}
    {status === 'conflict' && <Button label={copy('Reload draft', 'Taslağı yeniden yükle')} kind="outline" onPress={reload} />}
    <View style={styles.row}>{steps.map((name, index) => <Button key={name} label={name} selected={step === index}
      kind={step === index ? 'primary' : 'outline'} disabled={publishing} onPress={() => { setStep(index); setMessage('') }} />)}</View>
    {step === 0 && <DraftBasics trip={trip} patch={change} />}
    {step === 1 && <DraftDays trip={trip} patch={change} />}
    {step === 2 && <DraftExpenses trip={trip} patch={change} />}
    {step === 3 && <Panel>
      <Heading>{copy('Route preview', 'Rota önizlemesi')}</Heading>
      <Body>{[trip.city, trip.country, text[trip.experience]].filter(Boolean).join(' · ')}</Body>
      <View style={styles.row}>
        {(['private', 'public'] as const).map(visibility => <Button key={visibility}
          label={visibility === 'private' ? copy('Private', 'Özel') : copy('Public', 'Herkese açık')}
          kind={trip.visibility === visibility ? 'primary' : 'outline'} selected={trip.visibility === visibility} disabled={publishing}
          onPress={() => change({ visibility })} />)}
      </View>
      {trip.visibility === 'public' && <Body>{copy('Keep addresses and live locations out of your public text. Accommodation and travel dates stay hidden until you complete the trip.', 'Adres ve canlı konumları herkese açık metne ekleme. Konaklama ve tarihler, gezi tamamlanana dek gizli kalır.')}</Body>}
      {trip.days.flatMap(day => day.stops).filter(stop => trip.visibility === 'private' || canShareStop(stop, trip.experience === 'completed'))
        .map(stop => <Body key={stop.id}>{stop.name || copy('Unnamed stop', 'Adsız durak')}</Body>)}
      <Button label={publishing ? copy('Publishing…', 'Yayınlanıyor…') : copy('Publish trip', 'Rotayı yayınla')}
        onPress={() => void publish()} disabled={publishing || status === 'conflict'} />
    </Panel>}
    {message !== '' && <Body error>{message}</Body>}
    {step < 3 && <Button label={copy('Continue', 'Devam et')} onPress={() => setStep(step + 1)} />}
  </Screen>
}

export default function DraftScreen() {
  const { id, step } = useLocalSearchParams<{ id: string; step?: string }>()
  const { copy, text, session, initializing } = useMobile()
  const cache = useQueryClient()
  const user = session?.user.id ?? ''
  const key = ['member', user, 'draft', id]
  const result = useQuery({ queryKey: key, enabled: Boolean(user), queryFn: () => loadDraft(user, id) })
  const [epoch, setEpoch] = useState(0)
  const [error, setError] = useState(false)
  function update(trip: OwnedTrip) {
    cache.setQueryData(key, { trip, dirty: false, conflict: false })
    setEpoch(epoch + 1)
  }
  async function unpublish() {
    setError(false)
    try {
      await member('/me/trips/' + id + '/unpublish', { method: 'POST' })
      const fresh = await member<OwnedTrip>('/me/trips/' + id)
      await cacheDraft(user, { trip: fresh, dirty: false })
      update(fresh)
      void cache.invalidateQueries({ queryKey: ['member', user, 'trips'] })
      void cache.invalidateQueries({ queryKey: ['public'] })
    } catch {
      setError(true)
    }
  }

  if (initializing || (session && result.isPending)) return <Screen back><Loading /></Screen>
  if (!session) return <Screen back><SignInPrompt detail={copy('Sign in to edit your route.', 'Rotanı düzenlemek için giriş yap.')} /></Screen>
  if (result.isError || !result.data) return <Screen back>
    <Body error>{copy('Couldn’t open this draft.', 'Taslak açılamadı.')}</Body><Button label={text.retry} onPress={() => void result.refetch()} />
  </Screen>
  if (result.data.trip.publication !== 'draft') return <Screen back title={result.data.trip.title}>
    <Body>{copy('Your route is published. Unpublish it to make changes.', 'Rotan yayında. Değişiklik yapmak için yayından kaldır.')}</Body>
    <Button label={copy('Unpublish and edit', 'Yayından kaldır ve düzenle')} onPress={() => void unpublish()} />
    {error && <Body error>{copy('Couldn’t unpublish this route.', 'Rota yayından kaldırılamadı.')}</Body>}
  </Screen>
  const requested = Number(step)
  return <Editor key={id + ':' + epoch} owned={result.data} user={user} onReload={update}
    initialStep={Number.isInteger(requested) && requested >= 0 && requested <= 3 ? requested : 0} />
}
