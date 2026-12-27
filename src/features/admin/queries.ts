import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { loadStats, saveRules, type Choice } from './api'

const STATS_KEY = ['founder-stats']

/** The old numbers stay on screen while the new ones load. */
export const useStats = (choice: Choice) =>
  useQuery({
    queryKey: [...STATS_KEY, choice],
    queryFn: () => loadStats(choice),
    staleTime: 0,
    placeholderData: keepPreviousData,
  })

export function useSaveRules(onSaved: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: saveRules,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: STATS_KEY })
      onSaved()
    },
    onError: (error) => console.error('Could not save the alert limits', error),
  })
}
