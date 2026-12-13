import { useState } from 'react'
import { router } from 'expo-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { OwnedTrip } from '@trippath/types'
import { connectionFailed, member, profile } from '../../lib/data'
import { cachedRoutes } from '../../lib/offline'
import { useMobile } from '../../lib/provider'
import { Body, Button, Heading, Loading, Panel, Screen, SignInPrompt } from '../../components/ui'

export default function Create() {
  const { text, copy, session, initializing } = useMobile()
  const cache = useQueryClient()
  const key = ['member', session?.user.id, 'trips']
  const traveler = useQuery({ queryKey: ['member', session?.user.id, 'profile'], enabled: Boolean(session), queryFn: profile })
  const routes = useQuery({
    queryKey: key, enabled: Boolean(session && traveler.data),
    queryFn: () => member<Pick<OwnedTrip, 'id' | 'title' | 'publication' | 'city'>[]>('/me/trips'),
  })
  const cached = useQuery({
    queryKey: ['member', session?.user.id, 'offline-routes'],
    enabled: Boolean(session && (connectionFailed(traveler.error) || connectionFailed(routes.error))),
    queryFn: () => cachedRoutes(session?.user.id ?? ''),
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  async function create() {
    setBusy(true)
    setError(false)
    try {
      const trip = await member<{ id: string }>('/me/trips', { method: 'POST' })
      void cache.invalidateQueries({ queryKey: key })
      router.push({ pathname: '/draft/[id]', params: { id: trip.id } })
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  if (session && cached.data?.length && (connectionFailed(traveler.error) || connectionFailed(routes.error))) {
    return <Screen title={copy('My trips', 'Rotalarım')}>
      <Body>{copy('Routes stored on this device', 'Bu cihazda kayıtlı rotalar')}</Body>
      {cached.data.map(route => <Panel key={route.id}>
        <Heading>{route.title || copy('Untitled trip', 'Adsız rota')}</Heading>
        {route.canEdit && <Button label={copy('Open route', 'Rotayı aç')} kind="outline"
          onPress={() => router.push({ pathname: '/draft/[id]', params: { id: route.id } })} />}
        {route.canTravel && <Button label={copy('Travel mode', 'Seyahat modu')} icon="walk-outline"
          onPress={() => router.push({ pathname: '/travel/[id]', params: { id: route.id } })} />}
      </Panel>)}
      <Button label={text.retry} kind="plain" onPress={() => {
        if (traveler.isError) void traveler.refetch()
        if (routes.isError) void routes.refetch()
      }} />
    </Screen>
  }

  return <Screen title={copy('My trips', 'Rotalarım')}>
    {initializing ? <Loading /> : !session
      ? <SignInPrompt detail={copy('Sign in to create a route of your own.', 'Kendi rotanı oluşturmak için giriş yap.')} />
      : traveler.isPending ? <Loading /> : traveler.isError
        ? <Panel><Body error>{copy('Couldn’t load your profile.', 'Profilin yüklenemedi.')}</Body><Button label={text.retry} onPress={() => void traveler.refetch()} /></Panel>
        : !traveler.data
          ? <Panel><Body>{copy('Set up your profile before creating your first route.', 'İlk rotanı oluşturmadan önce profilini oluştur.')}</Body>
            <Button label={copy('Set up profile', 'Profil oluştur')} onPress={() => router.push('/profile')} /></Panel>
          : <>
            <Button label={text.create} icon="add-circle-outline" onPress={() => void create()} disabled={busy} />
            {error && <Body error>{copy('Couldn’t create a route. Check your connection and retry.', 'Rota oluşturulamadı. Bağlantını kontrol edip tekrar dene.')}</Body>}
            {routes.isPending ? <Loading /> : routes.isError
              ? <Panel><Body error>{copy('Couldn’t load your routes.', 'Rotaların yüklenemedi.')}</Body><Button label={text.retry} kind="outline" onPress={() => void routes.refetch()} /></Panel>
              : routes.data.length ? routes.data.map(route => <Panel key={route.id}>
                <Heading>{route.title || copy('Untitled trip', 'Adsız rota')}</Heading>
                {route.city && <Body>{route.city}</Body>}
                <Button label={route.publication === 'draft' ? copy('Open draft', 'Taslağı aç') : copy('Manage route', 'Rotayı düzenle')}
                  kind="outline" onPress={() => router.push({ pathname: '/draft/[id]', params: { id: route.id } })} />
                {route.publication === 'draft' && <Button label={copy('Travel mode', 'Seyahat modu')} kind="plain" icon="walk-outline"
                  onPress={() => router.push({ pathname: '/travel/[id]', params: { id: route.id } })} />}
              </Panel>) : <Panel><Body>{copy('Your drafts and published routes will appear here.', 'Taslakların ve yayınlanan rotaların burada görünecek.')}</Body></Panel>}
          </>}
  </Screen>
}
