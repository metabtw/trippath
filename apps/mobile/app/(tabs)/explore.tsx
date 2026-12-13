import { useState } from 'react'
import { View } from 'react-native'
import { useInfiniteQuery } from '@tanstack/react-query'
import { listTrips } from '@trippath/api-client'
import type { Experience } from '@trippath/types'
import { apiUrl } from '../../lib/environment'
import { useMobile } from '../../lib/provider'
import { Button, Field, Screen, styles } from '../../components/ui'
import { RouteCards } from '../../components/routes'

export default function Explore() {
  const { text, copy, locale } = useMobile()
  const [input, setInput] = useState('')
  const [q, setQuery] = useState('')
  const [experience, setExperience] = useState<Experience | undefined>()
  const results = useInfiniteQuery({
    queryKey: ['public', 'trips', q, experience, locale],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => listTrips(apiUrl, { q, experience, cursor: pageParam, locale, limit: '18' }, signal),
    getNextPageParam: page => page.nextCursor ?? undefined,
  })
  return <Screen title={text.explore}>
    <Field label={text.search} value={input} placeholder={text.searchPlaceholder} onChangeText={setInput}
      maxLength={120} returnKeyType="search" onSubmitEditing={() => setQuery(input.trim())} />
    <Button label={copy('Search', 'Ara')} icon="search-outline" onPress={() => setQuery(input.trim())} />
    <View style={styles.row}>
      <Button label={copy('All', 'Tümü')} kind={!experience ? 'primary' : 'outline'} selected={!experience} onPress={() => setExperience(undefined)} />
      {(['completed', 'planned', 'in_progress'] as const).map(state => <Button key={state} label={text[state]} selected={state === experience}
        kind={state === experience ? 'primary' : 'outline'} onPress={() => setExperience(state)} />)}
    </View>
    <RouteCards trips={results.data?.pages.flatMap(page => page.items) ?? []} loading={results.isPending} failed={results.isError}
      retry={() => void results.refetch()} more={results.hasNextPage ? () => void results.fetchNextPage() : undefined}
      fetching={results.isFetchingNextPage} />
  </Screen>
}
