import { useInfiniteQuery } from '@tanstack/react-query'
import type { CursorPage, TripSummary } from '@trippath/types'
import { member } from '../../lib/data'
import { useMobile } from '../../lib/provider'
import { Loading, Screen, SignInPrompt } from '../../components/ui'
import { RouteCards } from '../../components/routes'

export default function Saved() {
  const { text, copy, session, initializing, locale } = useMobile()
  const saved = useInfiniteQuery({
    queryKey: ['member', session?.user.id, 'saved', locale],
    enabled: Boolean(session),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => {
      const query = new URLSearchParams({ locale })
      if (pageParam) query.set('cursor', pageParam)
      return member<CursorPage<TripSummary>>('/me/saved?' + query.toString())
    },
    getNextPageParam: page => page.nextCursor ?? undefined,
  })
  return <Screen title={text.saved}>
    {initializing ? <Loading /> : session
      ? <RouteCards trips={saved.data?.pages.flatMap(page => page.items) ?? []} loading={saved.isPending} failed={saved.isError}
        retry={() => void saved.refetch()} more={saved.hasNextPage ? () => void saved.fetchNextPage() : undefined} fetching={saved.isFetchingNextPage} />
      : <SignInPrompt detail={copy('Sign in to keep your favorite routes together.', 'Favori rotalarını bir arada tutmak için giriş yap.')} />}
  </Screen>
}
