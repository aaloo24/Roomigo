import { create } from 'zustand'

export type Answer = 'yes' | 'no'
/** "unasked" until the browser's memory is read, and then only for people who were never asked. */
type State = { answer: Answer | 'unasked'; isReady: boolean }

const KEY = 'analytics'

/** The person's own answer about analytics, kept on this device. Nothing outside our own server is loaded before "yes". */
export const useConsent = create<State>(() => ({ answer: 'unasked', isReady: false }))

export function readConsent() {
  let saved: string | null = null
  try {
    saved = localStorage.getItem(KEY)
  } catch {
    // Storage can be switched off. Then we ask again next time.
  }
  // Browsers can say "don't share my data" for every site. That is a no, unless the person says yes to us.
  const refusesEverywhere = (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true
  const answer = saved === 'yes' || saved === 'no' ? saved : refusesEverywhere ? 'no' : 'unasked'
  useConsent.setState({ answer, isReady: true })
  return answer
}

export function saveConsent(answer: Answer) {
  try {
    localStorage.setItem(KEY, answer)
  } catch {
    // See above.
  }
  useConsent.setState({ answer, isReady: true })
}
