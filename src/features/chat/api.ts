import type { Database } from '../../lib/database.types'
import { getSupabase } from '../../lib/supabase'

export type Message = Pick<
  Database['public']['Tables']['messages']['Row'],
  'id' | 'seq' | 'sender_id' | 'body' | 'created_at'
>
export type Thread = { messages: Message[]; hasEarlier: boolean }

export const PAGE = 50
export const MAX_LENGTH = 1000
const columns = 'id, seq, sender_id, body, created_at'

async function loadPage(matchId: string, before?: number): Promise<Thread> {
  const supabase = await getSupabase()
  let query = supabase.from('messages').select(columns).eq('match_id', matchId)
  if (before !== undefined) query = query.lt('seq', before)
  const { data, error } = await query.order('seq', { ascending: false }).limit(PAGE)
  if (error) throw error
  return { messages: data.reverse(), hasEarlier: data.length === PAGE }
}

/** The newest messages, or only what came after the ones already here. */
export async function loadThread(matchId: string, known?: Thread): Promise<Thread> {
  const last = known?.messages.at(-1)
  if (!known || !last) return loadPage(matchId)
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from('messages')
    .select(columns)
    .eq('match_id', matchId)
    .gt('seq', last.seq)
    .order('seq')
  if (error) throw error
  return data.length ? { ...known, messages: [...known.messages, ...data] } : known
}

export async function loadEarlier(matchId: string, known: Thread): Promise<Thread> {
  const page = await loadPage(matchId, known.messages[0]?.seq)
  return { ...page, messages: [...page.messages, ...known.messages] }
}

export async function sendMessage(matchId: string, id: string, body: string) {
  const supabase = await getSupabase()
  const { error } = await supabase
    .rpc('send_message', { p_match: matchId, p_id: id, p_body: body })
    // On a dead connection, say so instead of waiting for minutes. Sending the same id again is safe.
    .abortSignal(AbortSignal.timeout(15_000))
  if (error) throw error
}

export async function readChat(matchId: string) {
  const supabase = await getSupabase()
  const { error } = await supabase.rpc('read_chat', { p_match: matchId })
  if (error) throw error
}

export async function askSampleToReply(matchId: string) {
  const supabase = await getSupabase()
  const { error } = await supabase.rpc('sample_reply', { p_match: matchId })
  if (error) throw error
}

/** Remembers that this person opened the app today. */
export async function markActive() {
  const supabase = await getSupabase()
  const { error } = await supabase.rpc('mark_active')
  if (error) throw error
}
