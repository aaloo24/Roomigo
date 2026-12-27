import type { Supabase } from '../../lib/supabase'
import { createSideClient, getSupabase } from '../../lib/supabase'
import { deleteAllRoomPhotos } from '../rooms/api'

export async function loadVerification() {
  const supabase = await getSupabase()
  const { data, error } = await supabase.from('verifications').select('email, domain, kind').maybeSingle()
  if (error) throw error
  return data
}

export async function removeVerification(userId: string) {
  const supabase = await getSupabase()
  const { error } = await supabase.from('verifications').delete().eq('user_id', userId)
  if (error) throw error
}

export type EmailCheck = { id: string; email: string; side: Supabase }

/**
 * Starts the check of a college or work address and sends the code. The code signs in to that address in a second
 * client, which proves who owns it, and the person's own session stays as it is.
 */
export async function startEmailCheck(
  email: string,
): Promise<{ answer: 'verified' | 'taken' | 'open' | 'limit' } | { answer: 'send'; check: EmailCheck }> {
  const supabase = await getSupabase()
  const { data, error } = await supabase.rpc('start_email_check', { p_email: email }).single()
  if (error) throw error
  if (data.answer !== 'send') return { answer: data.answer as 'verified' | 'taken' | 'open' | 'limit' }
  const side = await createSideClient()
  const { error: notSent } = await side.auth.signInWithOtp({ email })
  if (notSent) throw notSent
  return { answer: 'send', check: { id: data.check_id, email, side } }
}

export async function finishEmailCheck({ id, email, side }: EmailCheck, code: string) {
  // After a lost connection the code may already be used, while the second sign-in is still open.
  const { data: open } = await side.auth.getSession()
  if (!open.session) {
    const { error } = await side.auth.verifyOtp({ email, token: code, type: 'email' })
    if (error) throw error
  }
  const { data, error } = await side.rpc('finish_email_check', { p_check: id })
  if (error) throw error
  void side.auth.signOut({ scope: 'local' }).catch(() => {})
  return data as 'verified' | 'taken' | 'expired'
}

/** Photo files first: the database can't delete them, and refuses to delete the account while they exist. */
export async function deleteAccount(userId: string) {
  const supabase = await getSupabase()
  const { error: photos } = await supabase.storage.from('profile-photos').remove([`${userId}/1.jpg`, `${userId}/2.jpg`])
  if (photos) throw photos
  await deleteAllRoomPhotos(userId)
  const { error } = await supabase.rpc('delete_account')
  if (error) throw error
}
