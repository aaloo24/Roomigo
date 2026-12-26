import { useQuery } from '@tanstack/react-query'
import { site } from '../../config/site'
import { useUser } from '../auth/session'
import { loadAreas, loadMyProfile, photoAddress } from './api'

export const myProfileKey = (userId: string) => ['my-profile', userId]
export const PHOTO_KEY = ['photo']

export function useMyProfile() {
  const { userId } = useUser()
  return useQuery({ queryKey: myProfileKey(userId), queryFn: () => loadMyProfile(userId) })
}

export const useAreas = () =>
  useQuery({
    queryKey: ['areas', site.launchCity],
    queryFn: () => loadAreas(site.launchCity),
    staleTime: Infinity,
  })

export function usePhoto(path: string | null | undefined) {
  return useQuery({
    queryKey: [...PHOTO_KEY, path],
    queryFn: () => photoAddress(path!),
    enabled: !!path,
    staleTime: 50 * 60_000,
  }).data
}
