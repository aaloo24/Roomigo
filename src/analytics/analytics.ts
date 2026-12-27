import { followWithClarity } from './clarity'
import { readConsent, saveConsent, useConsent } from './consent'
import { forGoogle } from './events'
import { pageToGoogle, sendToGoogle, startGoogle } from './gtag'
import { forgetInPosthog, identifyInPosthog, sendToPosthog, startPosthog } from './posthog'
import type { Details, EventName, Events } from './types'

const env = import.meta.env
/** False until at least one tool has its ID. Then nobody is asked and nothing is sent. */
export const isConfigured = !!(env.VITE_POSTHOG_KEY || env.VITE_GA_ID || env.VITE_CLARITY_ID)

type Waiting = { event: EventName; details: Details; at: Date }
/** What happened before the person answered. It stays in memory, and is thrown away on "no". */
let waiting: Waiting[] = []
let user: string | undefined
const sent = new Set<string>()

const isAllowed = () => isConfigured && useConsent.getState().answer === 'yes'

function send({ event, details, at }: Waiting) {
  sendToPosthog(event, details, at)
  if (forGoogle.has(event)) sendToGoogle(event, details)
}

function start() {
  startPosthog()
  startGoogle()
  if (user) identifyInPosthog(user)
  pageToGoogle()
  followWithClarity(true)
  waiting.forEach(send)
  waiting = []
}

/** Call once, when the app opens. */
export function startAnalytics() {
  if (isConfigured && readConsent() === 'yes') start()
}

type Args<E extends EventName> = Events[E] extends undefined ? [event: E] : [event: E, details: Events[E]]

export function track<E extends EventName>(...[event, details]: Args<E>) {
  if (!isConfigured) return
  const one: Waiting = { event, details: details ?? {}, at: new Date() }
  if (isAllowed()) send(one)
  else if (useConsent.getState().answer === 'unasked' && waiting.length < 50) waiting.push(one)
}

/** For things that count once, however often a screen draws itself. "key" says which one it is. */
export function trackOnce<E extends EventName>(key: string, ...args: Args<E>) {
  const id = `${args[0]}:${key}`
  if (sent.has(id)) return
  sent.add(id)
  track<E>(...args)
}

/** The first page is reported when the tools start. */
export function pageChanged() {
  if (isAllowed()) pageToGoogle()
  followWithClarity(isAllowed())
}

export function identify(userId: string) {
  if (user === userId) return
  user = userId
  if (isAllowed()) identifyInPosthog(userId)
}

/** After signing out, so the next person on this device is somebody else. */
export function forgetUser() {
  if (!user) return
  user = undefined
  sent.clear()
  if (isAllowed()) forgetInPosthog()
}

export function allow() {
  saveConsent('yes')
  start()
}

/** Removes what the tools stored here. If they were running, the page loads again without them. */
export function refuse() {
  const wasRunning = isAllowed()
  saveConsent('no')
  waiting = []
  if (!wasRunning) return
  Object.keys(localStorage)
    .filter((key) => /^(ph_|__ph)/.test(key))
    .forEach((key) => localStorage.removeItem(key))
  const parts = location.hostname.split('.')
  const domains = ['', ...parts.map((_, index) => `; domain=.${parts.slice(index).join('.')}`)]
  for (const cookie of document.cookie.split('; ')) {
    const name = cookie.split('=')[0]!
    if (/^(_ga|_clck|_clsk|ph_)/.test(name)) {
      for (const domain of domains) document.cookie = `${name}=; path=/; max-age=0${domain}`
    }
  }
  location.reload()
}
