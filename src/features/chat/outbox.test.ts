import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearOutbox, forget, queue, retry, retryAll, useOutbox } from './outbox'

const states = () => useOutbox.getState().pending.map(({ body, state }) => `${body}: ${state}`)

describe('outbox', () => {
  beforeEach(() => {
    clearOutbox()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('sends one after another, in order', async () => {
    const sent: string[] = []
    const send = vi.fn(async ({ body }: { body: string }) => {
      await new Promise((done) => setTimeout(done, body === 'one' ? 20 : 1))
      sent.push(body)
    })
    await Promise.all([queue('a', 'one', send), queue('a', 'two', send)])
    expect(sent).toEqual(['one', 'two'])
    expect(states()).toEqual(['one: sent', 'two: sent'])
  })

  it('keeps everything after a failure and sends it with the same id later', async () => {
    const ids: string[] = []
    let isOffline = true
    const send = async ({ id }: { id: string }) => {
      ids.push(id)
      if (isOffline) throw new Error('offline')
    }
    await queue('a', 'one', send)
    expect(states()).toEqual(['one: failed'])
    await queue('a', 'two', send)
    expect(states()).toEqual(['one: failed', 'two: failed'])
    isOffline = false
    retryAll(send)
    await vi.waitFor(() => expect(states()).toEqual(['one: sent', 'two: sent']))
    expect(new Set(ids).size).toBe(2)
  })

  it('does not retry by itself when messages were sent too fast', async () => {
    const send = vi.fn().mockRejectedValueOnce({ code: 'PT429' }).mockResolvedValue(undefined)
    await queue('a', 'one', send)
    expect(states()).toEqual(['one: too_fast'])
    retryAll(send)
    expect(send).toHaveBeenCalledTimes(1)
    await retry('a', send)
    expect(states()).toEqual(['one: sent'])
  })

  it('forgets messages that arrived', async () => {
    await queue('a', 'one', async () => {})
    forget(new Set(useOutbox.getState().pending.map(({ id }) => id)))
    expect(states()).toEqual([])
  })
})
