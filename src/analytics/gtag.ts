import { cleanAddress, cleanReferrer } from './events'
import type { Details, EventName } from './types'

declare global {
  interface Window {
    dataLayer?: unknown[]
  }
}

// Google's script reads the "arguments" object itself. An array with the same content is ignored.
const gtag = function () {
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer!.push(arguments)
} as (...command: unknown[]) => void

let isOn = false

export function startGoogle() {
  const id = import.meta.env.VITE_GA_ID
  if (!id || isOn) return
  isOn = true
  window.dataLayer = []
  gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  })
  gtag('js', new Date())
  gtag('set', { page_location: cleanAddress(location), page_referrer: cleanReferrer(document.referrer) })
  gtag('config', id, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  })
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`
  document.head.append(script)
}

export function pageToGoogle() {
  if (!isOn) return
  gtag('set', { page_location: cleanAddress(location) })
  gtag('event', 'page_view')
}

export const sendToGoogle = (event: EventName, details: Details) => {
  if (isOn) gtag('event', event, details)
}
