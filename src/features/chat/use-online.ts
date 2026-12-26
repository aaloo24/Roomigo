import { useEffect, useState } from 'react'
import { openChannel } from '../../lib/live-channel'

/** Whether a match has the app open right now. */
export function useOnline(personId: string, isWatching: boolean) {
  const [isOnline, setIsOnline] = useState(false)
  useEffect(() => {
    if (!isWatching) return
    const close = openChannel('online', personId, (channel) =>
      channel
        .on('presence', { event: 'sync' }, () => setIsOnline(Object.keys(channel.presenceState()).length > 0))
        .subscribe((status) => {
          if (status !== 'SUBSCRIBED') setIsOnline(false)
        }),
    )
    return () => {
      close()
      setIsOnline(false)
    }
  }, [personId, isWatching])
  return isOnline
}
