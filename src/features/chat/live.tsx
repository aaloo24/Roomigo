import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { todayInIndia } from '../../lib/dates'
import { openChannel } from '../../lib/live-channel'
import { useUser } from '../auth/session'
import { useMyProfile } from '../profile/queries'
import { markActive } from './api'
import { useIsLive } from './live-state'
import { retryAll } from './outbox'
import { ONE_ROOM_KEY, ROOMS_KEY } from '../rooms/queries'
import { refresh, sender } from './queries'

/** Listens for new matches and messages on every signed-in screen, and shows matches that this person is online. */
export function Live() {
  const { userId } = useUser()
  const queryClient = useQueryClient()
  const hasProfile = Boolean(useMyProfile().data?.profile)

  // Once a day, also when the app stays open overnight. Only the day is saved, for the founder dashboard,
  // and not before the first profile step, where people confirm that they are 18 and agree.
  useEffect(() => {
    if (!hasProfile) return
    let marked = ''
    const mark = () => {
      const today = todayInIndia()
      if (document.visibilityState !== 'visible' || marked === today) return
      marked = today
      markActive().catch((error: unknown) => {
        marked = ''
        console.error('Could not count this visit', error)
      })
    }
    mark()
    document.addEventListener('visibilitychange', mark)
    return () => document.removeEventListener('visibilitychange', mark)
  }, [userId, hasProfile])

  useEffect(() => {
    const closeNews = openChannel('user', userId, (channel) =>
      channel
        .on('broadcast', { event: 'news' }, ({ payload }) => {
          void refresh(queryClient, payload.match as string)
          // A new match can be the answer to a question about a room, and a closed chat can hide one.
          void queryClient.invalidateQueries({ queryKey: ONE_ROOM_KEY })
        })
        .on('broadcast', { event: 'rooms' }, () => void queryClient.invalidateQueries({ queryKey: ROOMS_KEY }))
        .subscribe((status) => {
          const isLive = status === 'SUBSCRIBED'
          useIsLive.setState({ isLive })
          // Also after the connection was away: load what was missed, and send what was waiting.
          if (isLive) {
            void refresh(queryClient)
            void queryClient.invalidateQueries({ queryKey: ROOMS_KEY })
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
