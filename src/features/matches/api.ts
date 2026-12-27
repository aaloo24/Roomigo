import type { Database } from '../../lib/database.types'
import { getSupabase } from '../../lib/supabase'
import type { Details } from '../discover/api'

type Row = Database['public']['Functions']['my_matches']['Returns'][number]
type MaybeEmpty =
  'college' | 'company' | 'job_title' | 'photo_path' | 'verified_kind' | 'last_body' | 'last_at' | 'last_is_mine'
export type Match = Omit<Row, MaybeEmpty> & { [K in MaybeEmpty]: Row[K] | null }

export async function loadMatches(): Promise<Match[]> {
  const supabase = await getSupabase()
  const { data, error } = await supabase.rpc('my_matches')
  if (error) throw error
  return data
}

export async function loadMatchedPerson(matchId: string): Promise<Details | null> {
  const supabase = await getSupabase()
  const { data, error } = await supabase.rpc('matched_person', { p_match: matchId }).maybeSingle()
  if (error) throw error
  return data as Details | null
}

/** When they said they found a roommate, or null while they are looking. */
export async function loadFound(): Promise<string | null> {
  const supabase = await getSupabase()
  const { data, error } = await supabase.from('found_roommates').select('found_at').maybeSingle()
  if (error) throw error
  return data?.found_at ?? null
}

/** No match means they found someone outside the app. */
export async function saveFound(matchId?: string) {
  const supabase = await getSupabase()
  const { error } = await supabase.rpc('found_roommate', { p_match: matchId })
  if (error) throw error
}

export async function lookAgain() {
  const supabase = await getSupabase()
  const { error } = await supabase.rpc('look_again')
  if (error) throw error
}

export async function endMatch(matchId: string) {
  const supabase = await getSupabase()
  const { error } = await supabase.rpc('end_match', { p_match: matchId })
  if (error) throw error
}
