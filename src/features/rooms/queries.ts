import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { track } from '../../analytics/analytics'
import { useUser } from '../auth/session'
import { MATCHES_KEY, usePolling } from '../matches/queries'
import {
  answerRoomRequest,
  askAboutRoom,
  deleteRoom,
  findRooms,
  loadMyRooms,
  loadRoom,
  loadRoomPerson,
  loadRoomRequests,
  loadSavedRooms,
  roomPhotoAddress,
  ROOMS_A_PAGE,
  ROOMS_ON_MAP,
  setRoomOpen,
  setRoomSaved,
  type Room,
  type RoomRequest,
} from './api'
import type { RoomFilters } from './filters'

export const ROOMS_KEY = ['rooms']
const FEED_KEY = [...ROOMS_KEY, 'feed']
export const ONE_ROOM_KEY = [...ROOMS_KEY, 'one']
const SAVED_ROOMS_KEY = [...ROOMS_KEY, 'saved']

export const useRooms = (filters: RoomFilters) =>
  useInfiniteQuery({
    queryKey: [...FEED_KEY, filters],
    queryFn: ({ pageParam }) => findRooms(filters, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (last.length < ROOMS_A_PAGE ? undefined : pages.length * ROOMS_A_PAGE),
  })

/** Everything the map shows at once: the first 200 in the chosen order. */
export const useRoomsOnMap = (filters: RoomFilters) =>
  useQuery({ queryKey: [...ROOMS_KEY, 'map', filters], queryFn: () => findRooms(filters, 0, ROOMS_ON_MAP) })

export const useRoom = (id: string) => useQuery({ queryKey: [...ONE_ROOM_KEY, id], queryFn: () => loadRoom(id) })
export const useMyRooms = () => useQuery({ queryKey: [...ROOMS_KEY, 'mine'], queryFn: loadMyRooms, staleTime: 5_000 })
export const useSavedRooms = () => useQuery({ queryKey: SAVED_ROOMS_KEY, queryFn: loadSavedRooms, staleTime: 0 })

export const useRoomRequests = () =>
  useQuery({ queryKey: [...ROOMS_KEY, 'requests'], queryFn: loadRoomRequests, refetchInterval: usePolling() })

export const useRoomPerson = (personId: string) =>
  useQuery({ queryKey: [...ROOMS_KEY, 'person', personId], queryFn: () => loadRoomPerson(personId) })

export function useRoomPhoto(path: string | undefined) {
  return useQuery({
    queryKey: ['room-photo', path],
    queryFn: () => roomPhotoAddress(path!),
    enabled: !!path && !path.startsWith('sample/'),
    staleTime: 50 * 60_000,
  }).data
}

/** Saves or removes a room. The button changes at once, and changes back if that didn't work. */
export function useSetRoomSaved(onMessage: (message: string) => void) {
  const { userId } = useUser()
  const queryClient = useQueryClient()
  const show = (id: string, isSaved: boolean) => {
    const change = (room: Room) => (room.id === id ? { ...room, is_saved: isSaved } : room)
    queryClient.setQueriesData<InfiniteData<Room[]>>(
      { queryKey: FEED_KEY },
      (data) => data && { ...data, pages: data.pages.map((page) => page.map(change)) },
    )
    queryClient.setQueryData<Room | null>([...ONE_ROOM_KEY, id], (room) => room && change(room))
  }
  return useMutation({
    mutationFn: ({ room, save }: { room: Room; save: boolean }) => setRoomSaved(userId, room.id, save),
    onMutate: ({ room, save }) => show(room.id, save),
    onSuccess: (_, { save }) => {
      track(save ? 'room_saved' : 'room_unsaved')
      onMessage(save ? 'Saved. You find it under Saved, Rooms.' : 'Removed from your saved rooms.')
      return queryClient.invalidateQueries({ queryKey: SAVED_ROOMS_KEY })
    },
    onError: (error, { room, save }) => {
      console.error('Could not change the saved rooms', error)
      show(room.id, !save)
      onMessage('That didn’t work. Check your internet connection and try again.')
    },
  })
}

export function useAskAboutRoom(room: Room, onAnswer: (answer: Awaited<ReturnType<typeof askAboutRoom>>) => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (note: string) => askAboutRoom(room.id, note),
    onSuccess: (answer) => {
      if (answer === 'sent' || answer === 'matched') {
        track('room_request_sent', { kind: room.kind, sample: room.is_demo })
      }
      if (answer === 'matched') {
        track('match_created', { score: room.score, sample: room.is_demo })
        void queryClient.invalidateQueries({ queryKey: MATCHES_KEY })
      }
      onAnswer(answer)
      void queryClient.invalidateQueries({ queryKey: ROOMS_KEY })
    },
    onError: (error) => console.error('Could not ask about the room', error),
  })
}

export function useAnswerRequest(onAnswer: (answer: 'matched' | 'declined' | 'unavailable') => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ request, accept }: { request: RoomRequest; accept: boolean }) => answerRoomRequest(request, accept),
    onSuccess: (answer, { request }) => {
      if (answer !== 'unavailable') track('room_request_answered', { accepted: answer === 'matched' })
      if (answer === 'matched') track('match_created', { score: request.score, sample: request.is_demo })
      onAnswer(answer)
      void queryClient.invalidateQueries({ queryKey: MATCHES_KEY })
      return queryClient.invalidateQueries({ queryKey: ROOMS_KEY })
    },
    onError: (error) => console.error('Could not answer', error),
  })
}

export function useChangeRoom() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ room, to }: { room: Room; to: 'open' | 'hidden' | 'deleted' }) =>
      to === 'deleted' ? deleteRoom(room) : setRoomOpen(room.id, to === 'open'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ROOMS_KEY }),
    onError: (error) => console.error('Could not change the room', error),
  })
}
