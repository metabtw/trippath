import type { ExpoConfig } from 'expo/config'
import { brand } from '@trippath/config'
import { colors } from '@trippath/design-tokens'

const config: ExpoConfig = {
  name: brand.name,
  slug: 'trippath',
  version: '0.1.0',
  scheme: brand.scheme,
  userInterfaceStyle: 'automatic',
  orientation: 'portrait',
  platforms: ['ios', 'android'],
  icon: '../../packages/config/assets/icon.png',
  plugins: [
    'expo-router',
    'expo-secure-store',
    ['expo-splash-screen', {
      image: '../../packages/config/assets/icon.png',
      imageWidth: 96,
      backgroundColor: colors.background,
    }],
  ],
  ios: { bundleIdentifier: 'com.metabtw.trippath', supportsTablet: true },
  android: { package: 'com.metabtw.trippath', allowBackup: false },
}

export default config
