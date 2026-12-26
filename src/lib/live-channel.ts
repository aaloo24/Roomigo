import type { RealtimeChannel } from '@supabase/supabase-js'
import { getSupabase } from './supabase'

// Channels that are still closing. Opening the same one again has to wait for that.
const closing = new Map<string, Promise<unknown>>()

/** Opens a private live channel. The database decides who may join it. Returns a function that closes it. */
export function openChannel(kind: 'user' | 'online', id: string, start: (channel: RealtimeChannel) => void) {
  const topic = `${kind}:${id}`
  let isClosed = false
  let close = () => {}
  void (async () => {
    const supabase = await getSupabase()
    await supabase.realtime.setAuth()
    await closing.get(topic)
    if (isClosed) return
    const channel = supabase.channel(topic, {
      // Without "presence", the server only looks at who may hear messages, and refuses an "online" channel.
      config: { private: true, presence: { enabled: kind === 'online' } },
    })
    close = () => closing.set(topic, supabase.removeChannel(channel))
    start(channel)
  })().catch((error: unknown) => console.error(`Could not open the live channel ${topic}`, error))
  return () => {
    isClosed = true
    close()
  }
}
