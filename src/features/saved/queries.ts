import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { track } from '../../analytics/analytics'
import { forgetPerson, loadSaved, loadSavedIds, savePerson } from './api'

export const SAVED_KEY = ['saved']
const LIST_KEY = [...SAVED_KEY, 'list']
const IDS_KEY = [...SAVED_KEY, 'ids']

export const useSaved = () => useQuery({ queryKey: LIST_KEY, queryFn: loadSaved, staleTime: 0 })
export const useSavedIds = () => useQuery({ queryKey: IDS_KEY, queryFn: loadSavedIds })

type Change = { id: string; name: string; save: boolean }

/** Saves or removes someone. The button changes at once, and changes back if that didn't work. */
export function useSetSaved(onMessage: (message: string) => void) {
  const queryClient = useQueryClient()
  const show = ({ id }: Change, isSaved: boolean) =>
    queryClient.setQueryData<string[]>(IDS_KEY, (ids = []) =>
      isSaved ? [...new Set([...ids, id])] : ids.filter((one) => one !== id),
    )
  return useMutation({
    mutationFn: async ({ id, save }: Change) => {
      if (save) return savePerson(id)
      await forgetPerson(id)
      return 'removed' as const
    },
    onMutate: async (change) => {
      await queryClient.cancelQueries({ queryKey: IDS_KEY })
      show(change, change.save)
    },
    onSuccess: (answer, change) => {
      if (answer === 'saved') track('profile_saved')
      if (answer === 'removed') track('profile_unsaved')
      if (answer === 'full' || answer === 'unavailable') show(change, false)
      onMessage(
        {
          saved: `${change.name} is on your Saved list. They are never told.`,
          removed: `${change.name} is off your Saved list.`,
          full: 'Your Saved list is full. Remove someone first.',
          unavailable: `${change.name} isn’t available any more.`,
        }[answer],
      )
      return queryClient.invalidateQueries({ queryKey: LIST_KEY })
    },
    onError: (error, change) => {
      console.error('Could not change the Saved list', error)
      show(change, !change.save)
      onMessage('That didn’t work. Check your internet connection and try again.')
    },
  })
}
