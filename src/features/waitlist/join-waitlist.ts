import { getSupabase } from '../../lib/supabase'
import type { WaitlistEntry } from './schema'

// The answer is the same for a new and a repeated email, so nobody can test who is on the list.
export async function joinWaitlist({ email, city }: WaitlistEntry): Promise<void> {
  const supabase = await getSupabase()
  const { error } = await supabase.rpc('join_waitlist', { p_email: email, p_city: city })
  if (error) throw error
}
