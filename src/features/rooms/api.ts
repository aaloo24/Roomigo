import type { Database } from '../../lib/database.types'
import { newId } from '../../lib/id'
import { getSupabase } from '../../lib/supabase'
import type { Details } from '../discover/api'
import type { Spot } from '../map/geo'
import { shrinkPhoto } from '../profile/shrink-photo'
import type { RoomFilters } from './filters'
import type { Kind } from './options'
import type { RoomValues } from './schemas'

type Row = Database['public']['CompositeTypes']['room_card']
type MaybeEmpty =
  | 'description'
  | 'deposit'
  | 'room_type'
  | 'occupancy'
  | 'owner_photo'
  | 'owner_verified'
  | 'my_request'
  | 'lat'
  | 'lng'
  | 'distance'
// The generated types can't tell which columns are never empty.
export type Room = { [K in Exclude<keyof Row, MaybeEmpty | 'kind'>]: NonNullable<Row[K]> } & Pick<Row, MaybeEmpty> & {
    kind: Kind
  }

type RequestRow = Database['public']['Functions']['my_room_requests']['Returns'][number]
type RequestMaybeEmpty = 'note' | 'college' | 'company' | 'job_title' | 'photo_path' | 'verified_kind'
export type RoomRequest = Omit<RequestRow, RequestMaybeEmpty> & { [K in RequestMaybeEmpty]: string | null }

const BUCKET = 'room-photos'
export const ROOMS_A_PAGE = 24
export const ROOMS_ON_MAP = 200

function check<T>({ data, error }: { data: T; error: Error | null }): T {
  if (error) throw error
  return data
}

export async function findRooms(filters: RoomFilters, offset: number, limit = ROOMS_A_PAGE): Promise<Room[]> {
  const supabase = await getSupabase()
  return check(
    await supabase.rpc('find_rooms', {
      p_kind: filters.kind,
      p_max_rent: filters.maxRent,
      p_room_type: filters.roomType,
      p_nearby: filters.nearby,
      p_amenities: filters.amenities,
      p_sort: filters.sort,
      p_limit: limit,
      p_offset: offset,
    }),
  ) as Room[]
}

export async function loadRoom(id: string) {
  const supabase = await getSupabase()
  return check(await supabase.rpc('room', { p_room: id }).maybeSingle()) as Room | null
}

export async function loadMyRooms() {
  const supabase = await getSupabase()
  return check(await supabase.rpc('my_rooms')) as Room[]
}

export async function loadSavedRooms() {
  const supabase = await getSupabase()
  const [rooms, all] = await Promise.all([
    supabase.rpc('my_saved_rooms'),
    supabase.from('saved_rooms').select('room_id', { count: 'exact', head: true }),
  ])
  const shown = check(rooms) as Room[]
  if (all.error) throw all.error
  return { rooms: shown, hidden: Math.max(0, (all.count ?? 0) - shown.length) }
}

export async function setRoomSaved(userId: string, roomId: string, save: boolean) {
  const supabase = await getSupabase()
  const saved = supabase.from('saved_rooms')
  if (save) check(await saved.upsert({ user_id: userId, room_id: roomId }, { ignoreDuplicates: true }))
  else check(await saved.delete().eq('room_id', roomId))
}

/** Someone met through a room: its owner, or a person who asked about one of your rooms. */
export async function loadRoomPerson(personId: string): Promise<Details | null> {
  const supabase = await getSupabase()
  return check(await supabase.rpc('room_person', { p_person: personId }).maybeSingle()) as Details | null
}

export async function postRoom(id: string, values: RoomValues, photos: string[], pin: Spot | null) {
  const supabase = await getSupabase()
  return check(
    await supabase.rpc('post_room', {
      p_room: id,
      p_kind: values.kind,
      p_title: values.title,
      p_rent: values.rent,
      p_area_ids: values.areaIds,
      p_open_to: values.openTo,
      p_move_in: values.moveIn,
      p_amenities: values.amenities,
      p_photos: photos,
      p_lat: pin?.lat,
      p_lng: pin?.lng,
      // The generated types don't know that these may be empty.
      p_description: values.description as string,
      p_deposit: values.deposit as number,
      p_room_type: values.roomType as string,
      p_occupancy: values.occupancy as number,
    }),
  ) as 'saved' | 'full' | 'far'
}

export async function setRoomOpen(id: string, isOpen: boolean) {
  const supabase = await getSupabase()
  if (!check(await supabase.rpc('set_room_open', { p_room: id, p_open: isOpen }))) throw new Error('No such room')
}

export async function deleteRoom(room: Room) {
  const supabase = await getSupabase()
  check(await supabase.from('room_listings').delete().eq('id', room.id))
  await deleteRoomPhotos(room.photos)
}

export async function askAboutRoom(id: string, note: string) {
  const supabase = await getSupabase()
  return check(await supabase.rpc('ask_about_room', { p_room: id, p_note: note })) as
    'sent' | 'matched' | 'already' | 'unavailable' | 'limit'
}

export async function loadRoomRequests() {
  const supabase = await getSupabase()
  return check(await supabase.rpc('my_room_requests')) as RoomRequest[]
}

export async function answerRoomRequest({ room_id, id }: RoomRequest, accept: boolean) {
  const supabase = await getSupabase()
  return check(await supabase.rpc('answer_room_request', { p_room: room_id, p_sender: id, p_accept: accept })) as
    'matched' | 'declined' | 'unavailable'
}

/** Smaller than a profile photo, because a feed shows many of them. */
export const shrinkRoomPhoto = (file: Blob) => shrinkPhoto(file, { longest: 1200, quality: 0.75 })

export async function uploadRoomPhoto(userId: string, photo: Blob) {
  const supabase = await getSupabase()
  const path = `${userId}/${newId()}.jpg`
  check(await supabase.storage.from(BUCKET).upload(path, photo, { contentType: 'image/jpeg' }))
  return path
}

/** Files that stay behind are removed by tidyRoomPhotos later. */
export async function deleteRoomPhotos(paths: string[]) {
  if (!paths.length) return
  const supabase = await getSupabase()
  const { error } = await supabase.storage.from(BUCKET).remove(paths)
  if (error) console.error('Some old room photos are still stored', error)
}

/** Removes photos that were uploaded and never published. Younger than a day may belong to a form that is still open. */
export async function tidyRoomPhotos(userId: string) {
  const supabase = await getSupabase()
  const [files, rooms] = await Promise.all([supabase.storage.from(BUCKET).list(userId), loadMyRooms()])
  const used = new Set(rooms.flatMap((room) => room.photos))
  const yesterday = Date.now() - 24 * 3600_000
  await deleteRoomPhotos(
    (check(files) ?? [])
      .filter((file) => file.created_at && Date.parse(file.created_at) < yesterday)
      .map((file) => `${userId}/${file.name}`)
      .filter((path) => !used.has(path)),
  )
}

export async function deleteAllRoomPhotos(userId: string) {
  const supabase = await getSupabase()
  const files = check(await supabase.storage.from(BUCKET).list(userId)) ?? []
  if (files.length) check(await supabase.storage.from(BUCKET).remove(files.map((file) => `${userId}/${file.name}`)))
}

/** The bucket is private, so a photo is shown through an address that stops working after an hour. */
export async function roomPhotoAddress(path: string) {
  const supabase = await getSupabase()
  return check(await supabase.storage.from(BUCKET).createSignedUrl(path, 3600))?.signedUrl ?? null
}
