import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DECK_KEY } from '../discover/queries'
import { useIsLive } from '../chat/live-state'
import { loadFound, loadMatchedPerson, loadMatches, lookAgain, saveFound } from './api'

export const MATCHES_KEY = ['matches']
const FOUND_KEY = ['found']

/** While live updates are down, look for news every 20 seconds. */
export const usePolling = () => (useIsLive((state) => state.isLive) ? false : 20_000)

export const useMatches = () =>
  useQuery({ queryKey: MATCHES_KEY, queryFn: loadMatches, staleTime: 5_000, refetchInterval: usePolling() })

export const useMatchedPerson = (matchId: string) =>
  useQuery({ queryKey: ['matched-person', matchId], queryFn: () => loadMatchedPerson(matchId) })

export const useFound = () => useQuery({ queryKey: FOUND_KEY, queryFn: loadFound })

/** Turns "I found my roommate" on, or off with "again". */
export function useSetFound() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (choice: { matchId?: string } | 'again') =>
      choice === 'again' ? lookAgain() : saveFound(choice.matchId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: FOUND_KEY })
      await queryClient.resetQueries({ queryKey: DECK_KEY })
    },
    onError: (error) => console.error('Could not save whether they found a roommate', error),
  })
}
