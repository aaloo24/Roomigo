import { getSupabase } from '../../lib/supabase'

/** Counts for one group of people, over the chosen period. What each one means is in docs/ANALYTICS.md. */
export type Group = {
  kind: 'all' | 'work' | 'city'
  name: string
  joined: number
  finished: number
  swiped: number
  matched: number
  chatted: number
  new_profiles: number
  new_profiles_swiped: number
  senders: number
  senders_matched: number
  matches: number
  matches_chatted: number
  messages: number
  d1_joined: number
  d1_back: number
  d7_joined: number
  d7_back: number
  d30_joined: number
  d30_back: number
  hours_to_match: number | null
  hours_to_chat: number | null
}

type Card = 'users' | 'new_users' | 'profiles' | 'new_profiles' | 'swipes' | 'matches' | 'messages'
type Before = 'new_users_before' | 'swipes_before' | 'matches_before' | 'messages_before'
export type Series = 'daily' | 'weekly' | 'profiles' | 'matches' | 'messages'
export type Day = { day: string } & Record<Series, number>
export type Metric = 'onboarding' | 'match' | 'chat'
export type Rule = { metric: Metric; lowest: number; few: number }
export type Alert = Rule & { part: number | null; whole: number | null }

export type Stats = {
  today: string
  days: number
  cards: Record<Card | Before, number>
  series: Day[]
  groups: Group[]
  alerts: Alert[]
}

export type Choice = { days: number; samples: boolean }

// The database refuses everyone who is not an admin.
export async function loadStats({ days, samples }: Choice) {
  const supabase = await getSupabase()
  const { data, error } = await supabase.rpc('founder_stats', { p_days: days, p_samples: samples })
  if (error) throw error
  return data as Stats
}

export async function saveRules(rules: Rule[]) {
  const supabase = await getSupabase()
  for (const { metric, lowest, few } of rules) {
    const { error } = await supabase.rpc('set_alert_rule', { p_metric: metric, p_lowest: lowest, p_few: few })
    if (error) throw error
  }
}
