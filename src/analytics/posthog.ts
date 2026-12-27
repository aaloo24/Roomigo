import type { PostHog } from 'posthog-js'
import { keepAllowed } from './events'
import type { Details, EventName } from './types'

let loading: Promise<PostHog> | undefined

function load(key: string) {
  // The small build: no recordings, surveys or other parts, and it never loads code from another address.
  loading ??= import('posthog-js/dist/module.slim.no-external').then(({ default: posthog }) => {
    posthog.init(key, {
      api_host: import.meta.env.VITE_POSTHOG_HOST || 'https://eu.i.posthog.com',
      persistence: 'localStorage',
      person_profiles: 'identified_only',
      autocapture: false,
      capture_pageview: false,
      capture_pageleave: false,
      capture_performance: false,
      capture_exceptions: false,
      capture_heatmaps: false,
      capture_dead_clicks: false,
      rageclick: false,
      disable_session_recording: true,
      disable_surveys: true,
      disable_external_dependency_loading: true,
      advanced_disable_flags: true,
      before_send: (event) =>
        event && { ...event, properties: keepAllowed(event.properties), $set: undefined, $set_once: undefined },
    })
    return posthog as unknown as PostHog
  })
  return loading
}

const withPosthog = (use: (posthog: PostHog) => void) => {
  const key = import.meta.env.VITE_POSTHOG_KEY
  if (key) load(key).then(use, (error: unknown) => console.warn('PostHog did not load', error))
}

export const startPosthog = () => withPosthog(() => {})

export const sendToPosthog = (event: EventName, details: Details, at: Date) =>
  withPosthog((posthog) => posthog.capture(event, details, { timestamp: at }))

/** The random number of the account, so that visits on two devices count as one person. */
export const identifyInPosthog = (userId: string) => withPosthog((posthog) => posthog.identify(userId))

export const forgetInPosthog = () => {
  if (loading) withPosthog((posthog) => posthog.reset())
}
