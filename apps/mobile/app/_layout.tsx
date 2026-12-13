import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { Provider } from '../lib/provider'

export default function Root() {
  return <Provider>
    <StatusBar style="auto" />
    <Stack screenOptions={{ headerShown: false }} />
  </Provider>
}
