import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { track } from '../../analytics/analytics'
import type { IconName } from '../../components/icon'
import { site } from '../../config/site'
import { getSupabase } from '../../lib/supabase'
import { useUser } from '../auth/session'
import { myProfileKey } from '../profile/queries'
import type { Spot } from './geo'

export const placeKinds = {
  metro: { icon: 'train', one: 'Metro', many: 'Metro stations' },
  college: { icon: 'college', one: 'College', many: 'Colleges' },
  office: { icon: 'bag', one: 'Offices', many: 'Offices and IT parks' },
} as const satisfies Record<string, { icon: IconName; one: string; many: string }>
export type PlaceKind = keyof typeof placeKinds
export type Place = Spot & { id: number; kind: PlaceKind; name: string }

async function loadPlaces(city: string) {
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from('places')
    .select('id, kind, name, lat, lng')
    .eq('city', city)
    .order('name')
  if (error) throw error
  return data as Place[]
}

export const usePlaces = () =>
  useQuery({
    queryKey: ['places', site.launchCity],
    queryFn: () => loadPlaces(site.launchCity),
    staleTime: Infinity,
  })

/** The college, office or station that distances start from. Only the person themselves can see it. */
export function useChoosePlace(onDone: () => void) {
  const { userId } = useUser()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (place: Place | null) => {
      const supabase = await getSupabase()
      const { error } = await supabase
        .from('preferences')
        .update({ place_id: place?.id ?? null })
        .eq('id', userId)
      if (error) throw error
    },
    onSuccess: async (_, place) => {
      if (place) track('place_chosen', { kind: place.kind })
      await queryClient.invalidateQueries({ queryKey: myProfileKey(userId) })
      onDone()
      await queryClient.invalidateQueries({ queryKey: ['rooms'] })
    },
    onError: (error) => console.error('Could not save the place', error),
  })
}
