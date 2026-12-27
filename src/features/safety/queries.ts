import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { endMatch } from '../matches/api'
import { MATCHES_KEY } from '../matches/queries'
import { ROOMS_KEY } from '../rooms/queries'
import { SAVED_KEY } from '../saved/queries'
import {
  blockPerson,
  closeReport,
  liftPause,
  loadBlocked,
  loadIsAdmin,
  loadIsPaused,
  loadReports,
  reportPerson,
  unblockPerson,
} from './api'

export const BLOCKED_KEY = ['blocked']
const REPORTS_KEY = ['reports']

export const useBlocked = () => useQuery({ queryKey: BLOCKED_KEY, queryFn: loadBlocked })
export const useIsPaused = () => useQuery({ queryKey: ['paused'], queryFn: loadIsPaused })
export const useIsAdmin = () => useQuery({ queryKey: ['admin'], queryFn: loadIsAdmin })
export const useReports = () => useQuery({ queryKey: REPORTS_KEY, queryFn: loadReports, staleTime: 0 })

/** Everything that shows people, after someone appeared in it or disappeared from it. */
function useRefreshPeople() {
  const queryClient = useQueryClient()
  return () => {
    for (const queryKey of [BLOCKED_KEY, MATCHES_KEY, SAVED_KEY, ROOMS_KEY])
      void queryClient.invalidateQueries({ queryKey })
  }
}

// These callbacks run even when the live update closes the chat, and the sheet with it, before the answer is here.
export function useBlock(onBlocked: () => void) {
  const refresh = useRefreshPeople()
  return useMutation({
    mutationFn: blockPerson,
    onSuccess: () => {
      onBlocked()
      refresh()
    },
    onError: (error) => console.error('Could not block', error),
  })
}

export function useUnblock() {
  const refresh = useRefreshPeople()
  return useMutation({
    mutationFn: unblockPerson,
    onSuccess: refresh,
    onError: (error) => console.error('Could not unblock', error),
  })
}

export function useEndMatch(onEnded: () => void) {
  const refresh = useRefreshPeople()
  return useMutation({
    mutationFn: endMatch,
    onSuccess: () => {
      onEnded()
      refresh()
    },
    onError: (error) => console.error('Could not end the match', error),
  })
}

export function useReport(onBlocked: (answer: 'saved' | 'limit') => void) {
  const refresh = useRefreshPeople()
  return useMutation({
    mutationFn: reportPerson,
    onSuccess: (answer, { block }) => {
      if (!block) return
      onBlocked(answer)
      refresh()
    },
    onError: (error) => console.error('Could not send the report', error),
  })
}

export function useDecide() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (choice: { reportId: string; outcome: 'no_action' | 'paused' } | { lift: string }) =>
      'lift' in choice ? liftPause(choice.lift) : closeReport(choice.reportId, choice.outcome),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: REPORTS_KEY }),
    onError: (error) => console.error('Could not save the decision', error),
  })
}
