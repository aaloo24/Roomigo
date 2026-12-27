import type { EventName } from './types'

/** Google Analytics is only for where visitors come from and whether they join, so it gets nothing else. */
export const forGoogle: ReadonlySet<EventName> = new Set<EventName>([
  'cta_clicked',
  'waitlist_joined',
  'google_login_started',
  'google_login_success',
  'google_login_failed',
  'email_login_started',
  'email_login_success',
  'onboarding_started',
  'onboarding_completed',
])

/** Where the app has pages. Everything else in an address could say something about a person. */
export function cleanPath(pathname: string) {
  const [, first = '', second = '', third = ''] = pathname.split('/')
  if (first === 'chat' && second) return '/chat/:person'
  if (first === 'rooms' && second && second !== 'new' && second !== 'mine') return '/rooms/:room'
  if (first === 'profile' && second === 'edit' && third) return '/profile/edit'
  return `/${first}`
}

const campaign = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']

/** The address without ids, sign-in codes and other extras. Only the campaign words of a link stay. */
export function cleanAddress({ origin, pathname, search }: Pick<Location, 'origin' | 'pathname' | 'search'>) {
  const all = new URLSearchParams(search)
  const kept = new URLSearchParams(campaign.flatMap((key) => (all.get(key) ? [[key, all.get(key)!]] : [])))
  return `${origin}${cleanPath(pathname)}${kept.size ? `?${kept}` : ''}`
}

/** Only the site someone came from, not the page on it. */
export const cleanReferrer = (referrer: string) => (referrer ? `${new URL(referrer).origin}/` : '')

// PostHog adds many details by itself, such as full addresses and page titles. Only these pass. The last line is ours.
const allowed = new Set([
  'token',
  'distinct_id',
  '$device_id',
  '$user_id',
  '$session_id',
  '$window_id',
  '$insert_id',
  '$time',
  '$anon_distinct_id',
  '$is_identified',
  '$process_person_profile',
  '$lib',
  '$lib_version',
  '$browser',
  '$os',
  '$device_type',
  '$referring_domain',
  ...campaign,
  ...['cta', 'step', 'number', 'section', 'score', 'sample', 'people', 'best_score', 'kind', 'accepted'],
])

export const keepAllowed = (details: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(details).filter(([key]) => allowed.has(key)))
