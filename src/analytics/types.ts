import type { SectionId } from '../features/profile/options'
import type { PlaceKind } from '../features/map/places'
import type { Kind } from '../features/rooms/options'

/**
 * Everything we measure, and the only details that go with it. Never add names, addresses, message text, gender,
 * habits, or anything else that says who someone is. docs/ANALYTICS.md explains each event.
 */
export type Events = {
  // Acquisition
  landing_page_viewed: undefined
  cta_clicked: { cta: 'nav_get_started' | 'hero_get_started' | 'hero_explore' }
  waitlist_joined: undefined
  google_login_started: undefined
  google_login_success: undefined
  google_login_failed: undefined
  email_login_started: undefined
  email_login_success: undefined
  // Onboarding
  onboarding_started: undefined
  onboarding_step_completed: { step: SectionId; number: number }
  onboarding_completed: undefined
  // Profile
  profile_created: undefined
  profile_updated: { section: SectionId }
  profile_picture_uploaded: undefined
  // Discovery. "sample" marks the made-up people that only testers see.
  discover_screen_opened: undefined
  profile_card_viewed: { score: number; sample: boolean }
  compatibility_calculated: { people: number; best_score: number }
  swipe_left: { score: number; sample: boolean }
  swipe_right: { score: number; sample: boolean }
  super_like: { score: number; sample: boolean }
  // Matching
  match_created: { score: number; sample: boolean }
  match_viewed: { sample: boolean }
  match_opened: { sample: boolean }
  // Chat
  chat_opened: { sample: boolean }
  conversation_started: { sample: boolean }
  message_sent: { sample: boolean }
  // Saved
  profile_saved: undefined
  profile_unsaved: undefined
  // Rooms
  rooms_opened: undefined
  room_opened: { kind: Kind; sample: boolean }
  room_posted: { kind: Kind }
  room_saved: undefined
  room_unsaved: undefined
  room_request_sent: { kind: Kind; sample: boolean }
  room_request_answered: { accepted: boolean }
  rooms_map_opened: undefined
  place_chosen: { kind: PlaceKind }
  // Compatibility
  quiz_started: undefined
  quiz_completed: undefined
}

export type EventName = keyof Events
export type Details = Record<string, string | number | boolean>
