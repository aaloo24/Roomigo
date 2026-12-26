import { getSupabase } from '../../lib/supabase'
import { PRIVACY_VERSION } from '../legal/version'
import type { SectionId } from './options'
import type { Basics, Lifestyle, Search, Work } from './schemas'

const BUCKET = 'profile-photos'

function check<T>({ data, error }: { data: T; error: Error | null }): T {
  if (error) throw error
  return data
}

export async function loadMyProfile(userId: string) {
  const supabase = await getSupabase()
  const [profile, details, lifestyle, preferences] = await Promise.all([
    supabase.from('profiles').select().eq('id', userId).maybeSingle(),
    supabase.from('profile_private').select().eq('id', userId).maybeSingle(),
    supabase.from('lifestyle').select().eq('id', userId).maybeSingle(),
    supabase.from('preferences').select().eq('id', userId).maybeSingle(),
  ])
  return {
    profile: check(profile),
    details: check(details),
    lifestyle: check(lifestyle),
    preferences: check(preferences),
  }
}

export type MyProfile = Awaited<ReturnType<typeof loadMyProfile>>

/** The first step without saved answers. This is what lets someone carry on from another device. */
export function firstUnfinished({ profile, details, lifestyle, preferences }: MyProfile): SectionId {
  if (!profile || !details) return 'basics'
  if (!profile.occupation) return 'work'
  if (!lifestyle) return 'lifestyle'
  if (!preferences) return 'search'
  return 'photo'
}

export async function loadAreas(city: string) {
  const supabase = await getSupabase()
  return check(await supabase.from('localities').select().eq('city', city).order('id')) ?? []
}

export type Area = Awaited<ReturnType<typeof loadAreas>>[number]

export async function saveBasics(id: string, values: Basics, agreed: boolean) {
  const supabase = await getSupabase()
  // Consent comes first, so nothing personal is ever stored without it.
  if (agreed) {
    check(await supabase.from('consents').insert({ user_id: id, document: 'privacy', version: PRIVACY_VERSION }))
  }
  check(
    await supabase
      .from('profile_private')
      .upsert({ id, last_name: values.lastName, date_of_birth: values.dateOfBirth }),
  )
  check(await supabase.from('profiles').upsert({ id, first_name: values.firstName, gender: values.gender }))
}

export async function saveWork(id: string, values: Work) {
  const supabase = await getSupabase()
  check(await supabase.from('profiles').update(values).eq('id', id))
}

export async function saveLifestyle(id: string, values: Lifestyle) {
  const supabase = await getSupabase()
  check(await supabase.from('lifestyle').upsert({ id, ...values }))
}

export async function saveSearch(id: string, values: Search) {
  const supabase = await getSupabase()
  check(await supabase.from('preferences').upsert({ id, ...values }))
}

export async function saveBio(id: string, bio: string | null) {
  const supabase = await getSupabase()
  check(await supabase.from('profiles').update({ bio }).eq('id', id))
}

export async function completeProfile() {
  const supabase = await getSupabase()
  check(await supabase.rpc('complete_profile'))
}

/** Uploads beside the current photo, then switches over, so a failed upload never loses the old one. */
export async function savePhoto(id: string, current: string | null, photo: Blob) {
  const supabase = await getSupabase()
  const next = current === `${id}/1.jpg` ? `${id}/2.jpg` : `${id}/1.jpg`
  check(await supabase.storage.from(BUCKET).upload(next, photo, { contentType: 'image/jpeg', upsert: true }))
  check(await supabase.from('profiles').update({ photo_path: next }).eq('id', id))
  if (current) await deleteFile(current)
}

export async function removePhoto(id: string, current: string) {
  const supabase = await getSupabase()
  check(await supabase.storage.from(BUCKET).remove([current]))
  check(await supabase.from('profiles').update({ photo_path: null }).eq('id', id))
}

async function deleteFile(path: string) {
  const supabase = await getSupabase()
  const { error } = await supabase.storage.from(BUCKET).remove([path])
  if (error) console.error('The old photo is still stored and will be overwritten next time', error)
}

/** The bucket is private, so a photo is shown through an address that stops working after an hour. */
export async function photoAddress(path: string) {
  const supabase = await getSupabase()
  return check(await supabase.storage.from(BUCKET).createSignedUrl(path, 3600))?.signedUrl ?? null
}
