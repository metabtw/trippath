import type { ReactNode } from 'react'
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  useColorScheme, type TextInputProps,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Ionicons from '@expo/vector-icons/Ionicons'
import { router } from 'expo-router'
import { colors, darkColors } from '@trippath/design-tokens'
import { useMobile } from '../lib/provider'

type Icon = keyof typeof Ionicons.glyphMap

export function usePalette() {
  const dark = useColorScheme() === 'dark'
  return dark ? { ...darkColors, tint: '#24423a', onPrimary: '#152822', error: '#f39797' }
    : { ...colors, tint: colors.primaryLight, onPrimary: '#fff', error: colors.error }
}

export function Screen({ children, title, subtitle, back = false }: {
  children: ReactNode
  title?: string
  subtitle?: string
  back?: boolean
}) {
  const theme = usePalette()
  const { copy } = useMobile()
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: theme.background }}>
    <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      {back && <Button label={copy('Back', 'Geri')} kind="plain" icon="arrow-back" onPress={() => {
        if (router.canGoBack()) router.back()
        else router.replace('/')
      }} />}
      {title && <View style={styles.heading}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>{title}</Text>
        {subtitle && <Text style={[styles.description, { color: theme.textSecondary }]}>{subtitle}</Text>}
      </View>}
      {children}
    </ScrollView>
  </SafeAreaView>
}

export function Button({ label, onPress, icon, kind = 'primary', disabled = false, selected }: {
  label: string
  onPress: () => void
  icon?: Icon
  kind?: 'primary' | 'outline' | 'plain'
  disabled?: boolean
  selected?: boolean
}) {
  const theme = usePalette()
  const foreground = kind === 'primary' ? theme.onPrimary : theme.primary
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled, selected }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.button, {
      backgroundColor: kind === 'primary' ? theme.primary : kind === 'outline' ? theme.surface : 'transparent',
      borderColor: kind === 'outline' ? theme.border : 'transparent',
      opacity: disabled ? .5 : pressed ? .75 : 1,
    }]}>
    {icon && <Ionicons name={icon} size={18} color={foreground} />}
    <Text style={{ color: foreground, fontWeight: '700', flexShrink: 1, textAlign: 'center' }}>{label}</Text>
  </Pressable>
}

export function Field({ label, ...props }: { label: string } & TextInputProps) {
  const theme = usePalette()
  return <View style={styles.field}>
    <Text style={{ color: theme.text, fontWeight: '700' }}>{label}</Text>
    <TextInput {...props} accessibilityLabel={label} placeholderTextColor={theme.textSecondary}
      style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.background }, props.style]} />
  </View>
}

export function Panel({ children }: { children: ReactNode }) {
  const theme = usePalette()
  return <View style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.border }]}>{children}</View>
}

export function Body({ children, error = false }: { children: ReactNode; error?: boolean }) {
  const theme = usePalette()
  return <Text accessibilityRole={error ? 'alert' : undefined} style={[styles.description, {
    color: error ? theme.error : theme.textSecondary,
  }]}>{children}</Text>
}

export function Heading({ children }: { children: ReactNode }) {
  const theme = usePalette()
  return <Text accessibilityRole="header" style={[styles.headingSmall, { color: theme.text }]}>{children}</Text>
}

export function Loading() {
  const theme = usePalette()
  const { text } = useMobile()
  return <ActivityIndicator animating accessibilityLabel={text.loading} color={theme.primary} />
}

export function SignInPrompt({ detail }: { detail: string }) {
  const { text } = useMobile()
  return <Panel><Body>{detail}</Body><Button label={text.signIn} icon="log-in-outline" onPress={() => router.push('/sign-in')} /></Panel>
}

export const styles = StyleSheet.create({
  screen: { paddingHorizontal: 20, paddingTop: 15, paddingBottom: 42, gap: 15, width: '100%', maxWidth: 760, alignSelf: 'center' },
  heading: { gap: 6, marginBottom: 5 },
  title: { fontSize: 38, fontWeight: '800', letterSpacing: -2.1, lineHeight: 42 },
  headingSmall: { fontSize: 20, fontWeight: '800', letterSpacing: -.45 },
  description: { fontSize: 14, lineHeight: 21 },
  button: { minHeight: 44, paddingHorizontal: 13, paddingVertical: 9, borderWidth: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
  field: { gap: 5 },
  input: { borderWidth: 1, borderRadius: 11, minHeight: 45, paddingHorizontal: 10, paddingVertical: 8, fontSize: 15 },
  panel: { padding: 14, gap: 9, borderWidth: 1, borderRadius: 19 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' },
  section: { gap: 11 },
})
