import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { openChannel } from '../../lib/live-channel'
import { useUser } from '../auth/session'
import { useIsLive } from './live-state'
import { retryAll } from './outbox'
import { refresh, sender } from './queries'

/** Listens for new matches and messages on every signed-in screen, and shows matches that this person is online. */
export function Live() {
  const { userId } = useUser()
  const queryClient = useQueryClient()

  useEffect(() => {
    const closeNews = openChannel('user', userId, (channel) =>
      channel
        .on('broadcast', { event: 'news' }, ({ payload }) => void refresh(queryClient, payload.match as string))
        .subscribe((status) => {
          const isLive = status === 'SUBSCRIBED'
          useIsLive.setState({ isLive })
          // Also after the connection was away: load what was missed, and send what was waiting.
          if (isLive) {
            void refresh(queryClient)
            retryAll(sender(queryClient))
          }
        }),
    )
    const closeOnline = openChannel('online', userId, (channel) =>
      channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') void channel.track({})
      }),
    )
    const onOnline = () => retryAll(sender(queryClient))
    window.addEventListener('online', onOnline)
    return () => {
      closeNews()
      closeOnline()
      window.removeEventListener('online', onOnline)
      useIsLive.setState({ isLive: false })
    }
  }, [userId, queryClient])

  return null
}
