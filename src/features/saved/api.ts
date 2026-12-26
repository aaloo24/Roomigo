import type { Database } from '../../lib/database.types'
import { getSupabase } from '../../lib/supabase'
import type { Details } from '../discover/api'

type Row = Database['public']['Functions']['my_saved']['Returns'][number]
/** Someone on the list, with what the signed-in person already decided about them. */
export type SavedPerson = Details & Pick<Row, 'is_match'> & { my_action: 'pass' | 'key' | 'super' | null }

export async function loadSaved(): Promise<SavedPerson[]> {
  const supabase = await getSupabase()
  const { data, error } = await supabase.rpc('my_saved')
  if (error) throw error
  return data as SavedPerson[]
}

/** Also counts people who can't be shown right now, for example because they found a roommate. */
export async function loadSavedIds(): Promise<string[]> {
  const supabase = await getSupabase()
  const { data, error } = await supabase.from('favorites').select('person_id')
  if (error) throw error
  return data.map((row) => row.person_id)
}

export async function savePerson(id: string) {
  const supabase = await getSupabase()
  const { data, error } = await supabase.rpc('save_person', { p_target: id })
  if (error) throw error
  return data as 'saved' | 'unavailable' | 'full'
}

export async function forgetPerson(id: string) {
  const supabase = await getSupabase()
  const { error } = await supabase.from('favorites').delete().eq('person_id', id)
  if (error) throw error
}
