import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useUser } from '../auth/session'
import { countSampleSwipes, hasSuperKey, loadDeck, loadFilters, saveFilters, type Filters } from './api'

export const DECK_KEY = ['deck']
export const SUPER_KEY = ['super-key']
const filtersKey = (userId: string) => ['filters', userId]

// Never kept after leaving the screen: an old deck could show someone who has been decided about since.
export const useDeck = () =>
  useQuery({ queryKey: DECK_KEY, queryFn: loadDeck, staleTime: Infinity, gcTime: 0, refetchOnReconnect: false })

export const useSuperKey = () => useQuery({ queryKey: SUPER_KEY, queryFn: hasSuperKey })

export function useFilters() {
  const { userId } = useUser()
  return useQuery({ queryKey: filtersKey(userId), queryFn: () => loadFilters(userId) })
}

export const useSampleSwipes = () =>
  useQuery({ queryKey: ['sample-swipes'], queryFn: countSampleSwipes, staleTime: 0, gcTime: 0 })

export function useSaveFilters(onSaved?: () => void) {
  const { userId } = useUser()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (filters: Filters) => saveFilters(userId, filters),
    onSuccess: async (_, filters) => {
      queryClient.setQueryData(filtersKey(userId), filters)
      onSaved?.()
      // Starts over instead of showing the old people while the new ones load.
      await queryClient.resetQueries({ queryKey: DECK_KEY })
    },
    onError: (error) => console.error('Could not save the filters', error),
  })
}
