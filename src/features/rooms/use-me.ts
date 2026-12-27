import type { Mine } from '../discover/explain'
import type { Face } from '../profile/person-photo'
import { useAreas, useMyProfile } from '../profile/queries'

/** What every room screen needs to know about the signed-in person. "unfinished" means they still have to set up. */
export function useMe() {
  const query = useMyProfile()
  const areas = useAreas().data ?? []
  const { profile, preferences, lifestyle } = query.data ?? {}
  if (query.isPending) return { state: 'loading' } as const
  if (!query.data) return { state: 'failed', retry: () => void query.refetch() } as const
  if (!profile?.completed_at || !preferences || !lifestyle) return { state: 'unfinished' } as const
  const mine: Mine = { occupation: profile.occupation, preferences, lifestyle }
  const me: Face = { ...profile, is_demo: false }
  return { state: 'ready', me, mine, areas } as const
}

export type Me = Extract<ReturnType<typeof useMe>, { state: 'ready' }>
