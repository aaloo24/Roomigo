import { getSupabase } from '../../lib/supabase'
import { PRIVACY_VERSION, TERMS_VERSION } from './version'

const current = [
  { document: 'privacy', version: PRIVACY_VERSION },
  { document: 'terms', version: TERMS_VERSION },
]

export async function agree(userId: string) {
  const supabase = await getSupabase()
  const { error } = await supabase.from('consents').insert(current.map((row) => ({ ...row, user_id: userId })))
  if (error) throw error
}

/** True when someone agreed to an earlier text and not yet to today's. New people agree in the first profile step. */
export async function mustAgreeAgain(userId: string): Promise<boolean> {
  const supabase = await getSupabase()
  const { data, error } = await supabase.from('consents').select('document, version').eq('user_id', userId)
  if (error) throw error
  const isAgreed = ({ document, version }: (typeof current)[number]) =>
    data.some((row) => row.document === document && row.version === version)
  return data.length > 0 && !current.every(isAgreed)
}
