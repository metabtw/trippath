import { useState } from 'react'
import { Linking, View } from 'react-native'
import { router } from 'expo-router'
import { Body, Button, Field, Panel, Screen, styles } from '../components/ui'
import { auth } from '../lib/auth'
import { siteUrl } from '../lib/environment'
import { useMobile } from '../lib/provider'

export default function SignIn() {
  const { copy, text } = useMobile()
  const [creating, setCreating] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [notice, setNotice] = useState('')
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit() {
    setFailed(true)
    if (!auth) {
      setNotice(copy('The account service is currently unavailable.', 'Hesap servisine şu anda ulaşılamıyor.'))
      return
    }
    const address = email.trim()
    if (!address.includes('@') || (creating ? password.length < 8 : !password)) {
      setNotice(copy('Check your email and password.', 'E-posta adresini ve parolanı kontrol et.'))
      return
    }
    setBusy(true)
    setNotice('')
    try {
      const result = creating ? await auth.auth.signUp({ email: address, password }) : await auth.auth.signInWithPassword({ email: address, password })
      if (result.error) {
        setNotice(result.error.code === 'email_not_confirmed'
          ? copy('Verify your email using the link in your inbox.', 'Gelen kutundaki bağlantıyla e-postanı doğrula.')
          : copy('We couldn’t sign you in. Check your details and try again.', 'Oturum açılamadı. Bilgilerini kontrol edip tekrar dene.'))
      } else if (result.data.session) {
        router.replace('/profile')
      } else {
        setFailed(false)
        setNotice(copy('Check your inbox for an email verification link, then sign in.', 'Gelen kutundaki doğrulama bağlantısını aç, ardından giriş yap.'))
      }
    } catch {
      setNotice(copy('Try again when you’re connected.', 'İnternet bağlantın olduğunda tekrar dene.'))
    } finally {
      setBusy(false)
    }
  }

  return <Screen back title={creating ? text.join : text.signIn}>
    <Panel>
      <Field label={copy('Email address', 'E-posta adresi')} value={email} onChangeText={setEmail} keyboardType="email-address"
        autoCapitalize="none" autoComplete="email" maxLength={254} />
      <Field label={copy('Password', 'Parola')} value={password} onChangeText={setPassword} secureTextEntry maxLength={128}
        autoComplete={creating ? 'new-password' : 'current-password'} />
      {notice && <Body error={failed}>{notice}</Body>}
      <Button label={busy ? copy('Please wait…', 'Biraz bekle…') : creating ? copy('Create account', 'Hesap oluştur') : text.signIn}
        onPress={() => void submit()} disabled={busy} />
    </Panel>
    <View style={styles.row}>
      <Button label={creating ? text.signIn : text.join} onPress={() => { setCreating(!creating); setNotice('') }} kind="plain" />
      <Button label={copy('Reset password', 'Parolayı sıfırla')} onPress={() => {
        void Linking.openURL(siteUrl + '/auth/forgot-password').catch(() => {
          setFailed(true)
          setNotice(copy('Couldn’t open the reset page.', 'Parola sıfırlama sayfası açılamadı.'))
        })
      }} kind="plain" />
    </View>
  </Screen>
}
