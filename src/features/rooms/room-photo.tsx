import { Icon } from '../../components/icon'
import { PersonPhoto } from '../profile/person-photo'
import type { Room } from './api'
import { useRoomPhoto } from './queries'
import { sampleArt } from './sample-art'

/** One photo by its path. Fills the box around it. */
export function RoomPhoto({ path, alt = '' }: { path: string; alt?: string }) {
  const stored = useRoomPhoto(path)
  const address = sampleArt(path) ?? stored
  if (!address) return <span className="absolute inset-0 bg-[#fbe3d6] motion-safe:animate-pulse" />
  return (
    <img
      src={address}
      alt={alt}
      loading="lazy"
      decoding="async"
      draggable={false}
      className="absolute inset-0 size-full object-cover"
    />
  )
}

/** The first photo. Without one: the person, if they are looking for a place, or a drawing of a home. */
export function RoomCover({ room }: { room: Room }) {
  if (room.photos[0]) return <RoomPhoto path={room.photos[0]} />
  if (room.kind !== 'have') {
    return (
      <PersonPhoto
        person={{
          id: room.owner_id,
          first_name: room.owner_name,
          photo_path: room.owner_photo,
          is_demo: room.is_demo,
        }}
      />
    )
  }
  return (
    <span className="absolute inset-0 grid place-content-center justify-items-center gap-1 bg-[linear-gradient(150deg,#fdcfae,#fb9a63)] text-white">
      <Icon name="home" className="size-16" />
      <span className="text-ink text-[15px] leading-normal font-semibold">No photos yet</span>
    </span>
  )
}
