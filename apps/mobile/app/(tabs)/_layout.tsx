import { Tabs } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'
import { usePalette } from '../../components/ui'
import { useMobile } from '../../lib/provider'

export default function Navigation() {
  const theme = usePalette()
  const { text, copy } = useMobile()
  return <Tabs screenOptions={{
    headerShown: false,
    tabBarActiveTintColor: theme.primary,
    tabBarInactiveTintColor: theme.textSecondary,
    tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.border },
  }}>
    <Tabs.Screen name="index" options={{ title: text.home, tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" color={typeof color === 'string' ? color : theme.primary} size={size} /> }} />
    <Tabs.Screen name="explore" options={{ title: text.explore, tabBarIcon: ({ color, size }) => <Ionicons name="compass-outline" color={typeof color === 'string' ? color : theme.primary} size={size} /> }} />
    <Tabs.Screen name="create" options={{ title: copy('Create', 'Oluştur'), tabBarIcon: ({ size }) => <Ionicons name="add-circle" color={theme.primary} size={size + 5} /> }} />
    <Tabs.Screen name="saved" options={{ title: text.saved, tabBarIcon: ({ color, size }) => <Ionicons name="bookmark-outline" color={typeof color === 'string' ? color : theme.primary} size={size} /> }} />
    <Tabs.Screen name="profile" options={{ title: copy('Profile', 'Profil'), tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" color={typeof color === 'string' ? color : theme.primary} size={size} /> }} />
  </Tabs>
}
