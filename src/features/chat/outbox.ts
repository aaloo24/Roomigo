import { create } from 'zustand'
import { newId } from '../../lib/id'

export type Pending = {
  id: string
  matchId: string
  body: string
  created_at: string
  state: 'sending' | 'failed' | 'too_fast' | 'sent'
}

/** Messages on their way. They stay here when someone leaves the chat, so none gets lost while the app is open. */
export const useOutbox = create<{ pending: Pending[] }>(() => ({ pending: [] }))

const change = (update: (pending: Pending[]) => Pending[]) =>
  useOutbox.setState(({ pending }) => ({ pending: update(pending) }))

const setState = (matchId: string, from: Pending['state'][], state: Pending['state']) =>
  change((all) => all.map((one) => (one.matchId === matchId && from.includes(one.state) ? { ...one, state } : one)))

type Send = (message: Pending) => Promise<void>
const busy = new Set<string>()

// One at a time in each chat, so messages arrive in the order they were written.
async function flush(matchId: string, send: Send) {
  if (busy.has(matchId)) return
  busy.add(matchId)
  try {
    for (;;) {
      const next = useOutbox.getState().pending.find((one) => one.matchId === matchId && one.state === 'sending')
      if (!next) return
      await send(next)
      change((all) => all.map((one) => (one.id === next.id ? { ...one, state: 'sent' } : one)))
    }
  } catch (error) {
    console.error('Could not send a message', error)
    const isTooFast = (error as { code?: string }).code === 'PT429'
    setState(matchId, ['sending'], isTooFast ? 'too_fast' : 'failed')
  } finally {
    busy.delete(matchId)
  }
}

export function queue(matchId: string, body: string, send: Send) {
  const message: Pending = { id: newId(), matchId, body, created_at: new Date().toISOString(), state: 'sending' }
  // A new message also gives the ones that failed another try, so the order stays right.
  setState(matchId, ['failed', 'too_fast'], 'sending')
  change((all) => [...all, message])
  return flush(matchId, send)
}

export function retry(matchId: string, send: Send) {
  setState(matchId, ['failed', 'too_fast'], 'sending')
  return flush(matchId, send)
}

/** After the connection is back. */
export function retryAll(send: Send) {
  const waiting = useOutbox.getState().pending.filter((one) => one.state === 'failed')
  for (const matchId of new Set(waiting.map((one) => one.matchId))) void retry(matchId, send)
}

/** Drops messages that have arrived in the chat itself. */
export function forget(ids: ReadonlySet<string>) {
  if (useOutbox.getState().pending.some((one) => ids.has(one.id))) {
    change((all) => all.filter((one) => !ids.has(one.id)))
  }
}

export const clearOutbox = () => useOutbox.setState({ pending: [] })
