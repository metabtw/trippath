import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { AppState } from 'react-native'
import * as SecureStore from 'expo-secure-store'
import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query'
import type { Session } from '@supabase/supabase-js'
import { messages, type Locale } from '@trippath/localization'
import { auth } from './auth'

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 20_000, retry: 1 } } })
const languageKey = 'trippath.locale'
const Mobile = createContext<{
  locale: Locale
  setLocale: (locale: Locale) => void
  session: Session | null
  initializing: boolean
} | null>(null)

export function Provider({ children }: { children: ReactNode }) {
  const [locale, setLanguage] = useState<Locale>('en')
  const [session, setSession] = useState<Session | null>(null)
  const [initializing, setInitializing] = useState(Boolean(auth))

  useEffect(() => {
    void SecureStore.getItemAsync(languageKey).then(value => { if (value === 'tr') setLanguage('tr') }).catch(() => {})
    const listener = AppState.addEventListener('change', status => {
      focusManager.setFocused(status === 'active')
      if (status === 'active') void auth?.auth.startAutoRefresh()
      else void auth?.auth.stopAutoRefresh()
    })
    const subscription = auth?.auth.onAuthStateChange((event, value) => {
      setSession(value)
      setInitializing(false)
      if (event === 'SIGNED_OUT') queryClient.removeQueries({ queryKey: ['member'] })
    })
    return () => {
      subscription?.data.subscription.unsubscribe()
      listener.remove()
    }
  }, [])

  function setLocale(value: Locale) {
    setLanguage(value)
    void SecureStore.setItemAsync(languageKey, value).catch(() => {})
  }

  return <QueryClientProvider client={queryClient}>
    <Mobile.Provider value={{ locale, setLocale, session, initializing }}>{children}</Mobile.Provider>
  </QueryClientProvider>
}

export function useMobile() {
  const context = useContext(Mobile)
  if (!context) throw new Error('TripPath context is unavailable')
  const copy = (en: string, tr: string) => context.locale === 'tr' ? tr : en
  return { ...context, copy, text: messages[context.locale] }
}
