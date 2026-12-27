import type { Database } from '../../lib/database.types'
import { getSupabase } from '../../lib/supabase'

export const reasons = {
  fake: 'Fake profile or photo',
  scam: 'Asks for money or a deposit',
  rude: 'Rude or harassing',
  unsafe: 'Made me feel unsafe',
  underage: 'Seems to be under 18',
  other: 'Something else',
}
export type Reason = keyof typeof reasons

export async function blockPerson(id: string) {
  const supabase = await getSupabase()
  const { error } = await supabase.rpc('block_person', { p_target: id })
  if (error) throw error
}

export async function unblockPerson(id: string) {
  const supabase = await getSupabase()
  const { error } = await supabase.rpc('unblock_person', { p_target: id })
  if (error) throw error
}

export async function loadBlocked() {
  const supabase = await getSupabase()
  const { data, error } = await supabase.rpc('my_blocks')
  if (error) throw error
  return data
}

export type NewReport = { id: string; reason: Reason; details: string; block: boolean }

export async function reportPerson({ id, reason, details, block }: NewReport) {
  const supabase = await getSupabase()
  const { data, error } = await supabase.rpc('report_person', {
    p_target: id,
    p_reason: reason,
    p_details: details,
    p_block: block,
  })
  if (error) throw error
  return data as 'saved' | 'limit'
}

export async function loadIsPaused() {
  const supabase = await getSupabase()
  const { data, error } = await supabase.from('suspensions').select('user_id').maybeSingle()
  if (error) throw error
  return !!data
}

// For the people who read reports. The database checks that again on every call.
export async function loadIsAdmin() {
  const supabase = await getSupabase()
  const { data, error } = await supabase.rpc('am_admin')
  if (error) throw error
  return data
}

type Row = Database['public']['Functions']['list_reports']['Returns'][number]
type MaybeEmpty = 'reported_id' | 'photo_path' | 'details' | 'outcome'
export type Report = Omit<Row, MaybeEmpty | 'evidence'> & { [K in MaybeEmpty]: Row[K] | null } & {
  evidence: {
    bio: string | null
    note: string | null
    messages: { by_reporter: boolean; body: string; at: string }[]
    // Missing in reports from before rooms existed.
    rooms?: { title: string; description: string | null; rent: number; deposit: number | null }[]
    room_notes?: string[]
  }
}

export async function loadReports(): Promise<Report[]> {
  const supabase = await getSupabase()
  const { data, error } = await supabase.rpc('list_reports')
  if (error) throw error
  return data as Report[]
}

export async function closeReport(id: string, outcome: 'no_action' | 'paused') {
  const supabase = await getSupabase()
  const { error } = await supabase.rpc('close_report', { p_report: id, p_outcome: outcome })
  if (error) throw error
}

export async function liftPause(personId: string) {
  const supabase = await getSupabase()
  const { error } = await supabase.rpc('lift_pause', { p_person: personId })
  if (error) throw error
}
