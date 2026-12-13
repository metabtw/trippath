import { Image, StyleSheet, Text, View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import { router } from 'expo-router'
import { brand } from '@trippath/config'
import { listTrips } from '@trippath/api-client'
import { apiUrl } from '../../lib/environment'
import coast from '../../../web/public/italian-riviera.jpg'
import { useMobile } from '../../lib/provider'
import { Button, Heading, Screen } from '../../components/ui'
import { RouteCards } from '../../components/routes'

export default function Home() {
  const { locale, text } = useMobile()
  const trips = useQuery({ queryKey: ['public', 'trips', 'latest', locale], queryFn: ({ signal }) => listTrips(apiUrl, { limit: '12', locale }, signal) })
  return <Screen title={brand.name} subtitle={locale === 'tr' ? brand.trTagline : brand.tagline}>
    <View style={styles.figure}>
      <Image source={coast} style={styles.image} accessibilityLabel={text.location} />
      <Text style={styles.caption}>{text.location}</Text>
    </View>
    <Button label={text.heroAction} icon="compass-outline" onPress={() => router.push('/explore')} />
    <Heading>{text.latest}</Heading>
    <RouteCards trips={trips.data?.items ?? []} loading={trips.isPending} failed={trips.isError} retry={() => void trips.refetch()} />
  </Screen>
}

const styles = StyleSheet.create({
  figure: { height: 225, borderRadius: 21, overflow: 'hidden', backgroundColor: '#335d63' },
  image: { width: '100%', height: '100%', resizeMode: 'cover' },
  caption: { position: 'absolute', right: 10, bottom: 10, paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 18, backgroundColor: '#f8f9f6', color: '#172b29', fontWeight: '700', overflow: 'hidden' },
})
