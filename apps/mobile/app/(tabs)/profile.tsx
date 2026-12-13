import { useState } from 'react'
import { View } from 'react-native'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@trippath/api-client'
import type { Profile, Visibility } from '@trippath/types'
import { profileSchema } from '@trippath/validation'
import { Body, Button, Field, Heading, Loading, Panel, Screen, SignInPrompt, styles } from '../../components/ui'
import { auth } from '../../lib/auth'
import { member, profile } from '../../lib/data'
import { clearOffline } from '../../lib/offline'
import { useMobile } from '../../lib/provider'

function EditProfile({ existing, saved }: { existing: Profile | null; saved: (value: Profile) => void }) {
  const { copy } = useMobile()
  const [name, setName] = useState(existing?.displayName ?? '')
  const [username, setUsername] = useState(existing?.username ?? '')
  const [visibility, setVisibility] = useState<Visibility>(existing?.visibility ?? 'public')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [success, setSuccess] = useState(false)

  async function save() {
    const input = profileSchema.safeParse({ displayName: name, username, visibility })
    setSuccess(false)
    if (!input.success) {
      setError(copy('Add a display name and a username of 3–30 Latin letters, digits, or underscores.', 'Görünen ad ve 3–30 Latin harfinden, rakamdan veya alt çizgiden oluşan bir kullanıcı adı gir.'))
      return
    }
    setBusy(true)
    setError('')
    try {
      saved(await member<Profile>('/profiles/me', { method: 'PUT', body: JSON.stringify(input.data) }))
      setSuccess(true)
    } catch (failure) {
      setError(failure instanceof ApiError && failure.status === 409
        ? copy('That username is in use.', 'Bu kullanıcı adı zaten kullanılıyor.')
        : copy('Couldn’t save your profile. Try again.', 'Profilin kaydedilemedi. Tekrar dene.'))
    } finally {
      setBusy(false)
    }
  }

  return <Panel>
    <Heading>{existing ? copy('Your profile', 'Profilin') : copy('Set up your profile', 'Profilini oluştur')}</Heading>
    <Field label={copy('Display name', 'Görünen ad')} value={name} onChangeText={setName} maxLength={80} />
    <Field label={copy('Username', 'Kullanıcı adı')} value={username} onChangeText={setUsername} maxLength={30} autoCapitalize="none" />
    <Body>{copy('A private profile hides your published routes from public pages.', 'Özel profil, yayınlanan rotalarını herkese açık sayfalardan gizler.')}</Body>
    <View style={styles.row}>
      <Button label={copy('Public', 'Herkese açık')} onPress={() => setVisibility('public')} kind={visibility === 'public' ? 'primary' : 'outline'} />
      <Button label={copy('Private', 'Özel')} onPress={() => setVisibility('private')} kind={visibility === 'private' ? 'primary' : 'outline'} />
    </View>
    {error && <Body error>{error}</Body>}
    {success && <Body>{copy('Profile saved.', 'Profil kaydedildi.')}</Body>}
    <Button label={copy('Save profile', 'Profili kaydet')} onPress={() => void save()} disabled={busy} />
  </Panel>
}

export default function ProfileScreen() {
  const { copy, text, locale, setLocale, session, initializing } = useMobile()
  const cache = useQueryClient()
  const key = ['member', session?.user.id, 'profile']
  const result = useQuery({ queryKey: key, enabled: Boolean(session), queryFn: profile })
  const [error, setError] = useState('')
  async function signOut() {
    const response = await auth?.auth.signOut({ scope: 'local' })
    if (response?.error) setError(copy('Couldn’t sign out. Try again.', 'Oturum kapatılamadı. Tekrar dene.'))
    else if (session) await clearOffline(session.user.id).catch(() => {})
  }
  return <Screen title={copy('Profile', 'Profil')}>
    {initializing ? <Loading /> : !session
      ? <SignInPrompt detail={copy('Sign in to set up your traveler profile.', 'Gezgin profilini oluşturmak için giriş yap.')} />
      : result.isPending ? <Loading /> : result.isError
        ? <Panel><Body error>{copy('Your profile is temporarily unavailable.', 'Profiline şu anda ulaşılamıyor.')}</Body><Button label={text.retry} kind="outline" onPress={() => void result.refetch()} /></Panel>
        : <EditProfile key={session.user.id} existing={result.data} saved={value => cache.setQueryData(key, value)} />}
    <Panel>
      <Heading>{copy('Language', 'Dil')}</Heading>
      <View style={styles.row}>
        <Button label="English" onPress={() => setLocale('en')} kind={locale === 'en' ? 'primary' : 'outline'} />
        <Button label="Türkçe" onPress={() => setLocale('tr')} kind={locale === 'tr' ? 'primary' : 'outline'} />
      </View>
    </Panel>
    {session && <Button label={copy('Sign out', 'Oturumu kapat')} icon="log-out-outline" kind="outline" onPress={() => void signOut()} />}
    {error && <Body error>{error}</Body>}
  </Screen>
}
