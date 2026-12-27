type Clarity = { (...command: unknown[]): void; q?: unknown[][] }
declare global {
  interface Window {
    clarity?: Clarity
  }
}

// Recordings are for the public pages only. Behind the sign-in there are other people's photos, names and chats.
const recorded = ['/', '/signin', '/privacy', '/terms']
let hasBeenInside = false

/**
 * Starts recording on a public page. Clarity can't be stopped for good once it runs, because it starts again whenever
 * the address changes. So when someone goes inside, the page is loaded again without it.
 */
export function followWithClarity(isAllowed: boolean) {
  const id = import.meta.env.VITE_CLARITY_ID
  const isPublic = recorded.includes(location.pathname)
  if (!isPublic) {
    hasBeenInside = true
    if (window.clarity) location.reload()
    return
  }
  // A sign-in on its way has a one-time code in the address. After a visit inside, unsent messages may be waiting, and
  // loading the page again would lose them.
  const isSigningIn = new URLSearchParams(location.search).has('code')
  if (!id || !isAllowed || window.clarity || hasBeenInside || isSigningIn) return

  const clarity: Clarity = (...command) => (clarity.q ??= []).push(command)
  window.clarity = clarity
  clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' })
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.clarity.ms/tag/${encodeURIComponent(id)}`
  document.head.append(script)
}
