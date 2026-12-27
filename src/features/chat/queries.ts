import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { track } from '../../analytics/analytics'
import { MATCHES_KEY, usePolling } from '../matches/queries'
import type { Match } from '../matches/api'
import { askSampleToReply, loadEarlier, loadThread, readChat, sendMessage, type Thread } from './api'
import { forget, type Pending } from './outbox'

const THREAD_KEY = 'thread'
const threadKey = (matchId: string) => [THREAD_KEY, matchId]

export function useThread(matchId: string) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: threadKey(matchId),
    queryFn: async () => {
      const key = threadKey(matchId)
      const known = queryClient.getQueryData<Thread>(key)
      const thread = await loadThread(matchId, known)
      forget(new Set(thread.messages.map((message) => message.id)))
      // Earlier messages may have been added while this was loading.
      const now = queryClient.getQueryData<Thread>(key)
      if (!known || !now || now === known) return thread
      return { ...now, messages: [...now.messages, ...thread.messages.slice(known.messages.length)] }
    },
    staleTime: 0,
    refetchInterval: usePolling(),
  })
}

export function useEarlier(matchId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const known = queryClient.getQueryData<Thread>(threadKey(matchId))
      if (!known) return
      const { messages, hasEarlier } = await loadEarlier(matchId, known)
      const added = messages.slice(0, messages.length - known.messages.length)
      queryClient.setQueryData<Thread>(
        threadKey(matchId),
        (now) => now && { hasEarlier, messages: [...added, ...now.messages] },
      )
    },
    onError: (error) => console.error('Could not load earlier messages', error),
  })
}

/** Loads what changed: in one chat, or everywhere after the connection was away. */
export function refresh(queryClient: QueryClient, matchId?: string) {
  void queryClient.invalidateQueries({ queryKey: MATCHES_KEY })
  return queryClient.invalidateQueries({ queryKey: matchId ? threadKey(matchId) : [THREAD_KEY] })
}

const SAMPLE_REPLY_AFTER = 3000

/** What the outbox uses to send one message. */
export const sender =
  (queryClient: QueryClient) =>
  async ({ id, matchId, body }: Pending) => {
    // Nothing on screen yet means this one starts the conversation.
    const isFirst = queryClient.getQueryData<Thread>(threadKey(matchId))?.messages.length === 0
    await sendMessage(matchId, id, body)
    const match = queryClient.getQueryData<Match[]>(MATCHES_KEY)?.find((one) => one.match_id === matchId)
    const about = { sample: !!match?.is_demo }
    if (isFirst) track('conversation_started', about)
    track('message_sent', about)
    if (match?.is_demo) {
      setTimeout(
        () => askSampleToReply(matchId).catch((error: unknown) => console.error('No sample reply', error)),
        SAMPLE_REPLY_AFTER,
      )
    }
    await refresh(queryClient, matchId)
  }

export function useReadChat() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: readChat,
    onSuccess: (_, matchId) =>
      queryClient.setQueryData<Match[]>(MATCHES_KEY, (matches) =>
        matches?.map((match) => (match.match_id === matchId ? { ...match, unread: 0, is_new: false } : match)),
      ),
    onError: (error) => console.error('Could not mark the chat as read', error),
  })
}
