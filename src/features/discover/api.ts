import type { Database } from '../../lib/database.types'
import { todayInIndia } from '../../lib/dates'
import { getSupabase } from '../../lib/supabase'
import type { Answers } from '../quiz/questions'

type Row = Database['public']['Functions']['discover']['Returns'][number]
type MaybeEmpty =
  'college' | 'company' | 'job_title' | 'bio' | 'photo_path' | 'super_note' | 'verified_kind' | 'verified_domain'
// The generated types can't tell which columns of a function may be empty.
export type Person = Omit<Row, MaybeEmpty | 'quiz'> & { [K in MaybeEmpty]: string | null } & {
  /** Their quiz answers, once both of you took the quiz. */
  quiz: Answers | null
}
/** What someone shares, without how they came into the deck. */
export type Details = Omit<Person, 'sent_super' | 'super_note'>

export type Action = 'pass' | 'key' | 'super'
export type Answer = 'saved' | 'matched' | 'already' | 'unavailable' | 'super_used' | 'limit'

export type Filters = Omit<Database['public']['Tables']['filters']['Row'], 'id' | 'updated_at'>
export const noFilters: Filters = {
  occupation: null,
  flat: null,
  no_smoking: false,
  no_drinking: false,
  veg_only: false,
  nearby_only: false,
  age_min: 18,
  age_max: 99,
}

/** How many choices differ from "everyone". The two ages count as one. */
export function countFilters(filters: Filters) {
  const { age_min, age_max, ...rest } = filters
  return Object.values(rest).filter(Boolean).length + Number(age_min > 18 || age_max < 99)
}

export const BATCH = 20

export async function loadDeck(): Promise<Person[]> {
  const supabase = await getSupabase()
  const { data, error } = await supabase.rpc('discover', { p_limit: BATCH })
  if (error) throw error
  return data as Person[]
}

export async function sendSwipe(target: string, action: Action, note?: string): Promise<Answer> {
  const supabase = await getSupabase()
  const { data, error } = await supabase.rpc('swipe', { p_target: target, p_action: action, p_note: note })
  if (error) throw error
  return data as Answer
}

export async function loadFilters(userId: string): Promise<Filters> {
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from('filters')
    .select('occupation, flat, no_smoking, no_drinking, veg_only, nearby_only, age_min, age_max')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  return data ?? noFilters
}

export async function saveFilters(id: string, filters: Filters) {
  const supabase = await getSupabase()
  const { error } = await supabase.from('filters').upsert({ id, ...filters })
  if (error) throw error
}

/** One super key a day, counted by the day in India. The database checks it again. */
export async function hasSuperKey(): Promise<boolean> {
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from('swipes')
    .select('created_at')
    .eq('action', 'super')
    .order('created_at', { ascending: false })
    .limit(1)
  if (error) throw error
  return !data[0] || todayInIndia(new Date(data[0].created_at)) !== todayInIndia()
}

/** More than 0 only for testers who have been through sample people. */
export async function countSampleSwipes() {
  const supabase = await getSupabase()
  const { data, error } = await supabase.rpc('count_sample_swipes')
  if (error) throw error
  return data
}

export async function restartSamples() {
  const supabase = await getSupabase()
  const { error } = await supabase.rpc('restart_samples')
  if (error) throw error
}
