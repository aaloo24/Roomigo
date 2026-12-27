import { motion } from 'framer-motion'
import { Link } from 'react-router'
import { Icon } from '../../components/icon'
import { bouncy } from '../../lib/motion'
import type { Area } from '../profile/api'
import type { Place } from '../map/places'
import { Avatar } from '../profile/person-photo'
import { VerifiedMark } from '../profile/verified'
import type { Room } from './api'
import { kinds } from './options'
import { RoomCover } from './room-photo'
import { useSetRoomSaved } from './queries'
import { areaNames, distanceLine, rupees, sharing, when } from './words'

export function SaveRoomButton({ room, onMessage }: { room: Room; onMessage: (message: string) => void }) {
  const save = useSetRoomSaved(onMessage)
  return (
    <button
      type="button"
      disabled={save.isPending}
      aria-pressed={room.is_saved}
      aria-label={`Save ${room.title}`}
      onClick={() => save.mutate({ room, save: !room.is_saved })}
      className="btn text-brand grid size-[50px] cursor-pointer place-items-center rounded-full bg-white shadow-[0_8px_20px_-8px_rgba(140,70,30,.55)]"
    >
      <motion.span
        key={String(room.is_saved)}
        initial={room.is_saved ? { scale: 0.4, rotate: -20 } : false}
        animate={{ scale: 1, rotate: 0 }}
        transition={bouncy}
      >
        <Icon name={room.is_saved ? 'bookmarkFull' : 'bookmark'} className="size-[26px]" />
      </motion.span>
    </button>
  )
}

export function Rent({ room }: { room: Room }) {
  return (
    <>
      {room.kind !== 'have' && <span className="text-soft text-[15px] font-semibold">Up to </span>}
      <b className="font-extrabold">{rupees(room.rent)}</b>
      <span className="text-soft text-[15px] font-semibold"> a month</span>
    </>
  )
}

type Props = { room: Room; areas: Area[]; place?: Place; index: number; onMessage: (message: string) => void }

export function RoomCard({ room, areas, place, index, onMessage }: Props) {
  const distance = distanceLine(room, place)
  const shared = sharing(room)
  return (
    <motion.li
      initial={{ y: 40, scale: 0.94, opacity: 0 }}
      animate={{ y: 0, scale: 1, opacity: 1 }}
      transition={{ ...bouncy, delay: Math.min(index % 24, 8) * 0.05 }}
      className="relative min-w-0"
    >
      <Link
        to={`/rooms/${room.id}`}
        className="btn flex h-full flex-col rounded-[30px] bg-white p-2 shadow-[0_22px_40px_-24px_rgba(120,60,30,.45)]"
      >
        <span className="relative block aspect-[1.35] overflow-hidden rounded-[23px_23px_4px_4px] text-center text-8xl leading-none font-extrabold">
          <RoomCover room={room} />
          <span className="absolute top-3 left-3 flex gap-1.5 text-[14px] leading-tight font-bold">
            <span className="text-ink rounded-full bg-white px-3 py-1.5">{kinds[room.kind].chip}</span>
            {room.is_demo && <span className="bg-night rounded-full px-3 py-1.5 text-white">Sample</span>}
          </span>
          <span className="bg-good text-good-ink absolute right-3 bottom-3 rounded-full px-3 py-1.5 text-[14px] leading-tight font-bold">
            {room.score}% Match
          </span>
        </span>
        <span className="grid flex-1 content-start gap-1.5 px-3 pt-3.5 pb-3">
          <span className="text-[23px] leading-tight">
            <Rent room={room} />
          </span>
          <h2 className="line-clamp-2 text-lg break-words">{room.title}</h2>
          <span className="text-soft flex items-start gap-1.5 text-[15px]">
            <Icon name="pin" className="mt-0.5 size-[18px]" />
            <span className="min-w-0">
              <span className="line-clamp-1">{areaNames(room, areas)}</span>
              {distance && <span className="text-ink line-clamp-1 font-semibold">{distance}</span>}
            </span>
          </span>
          <span className="text-soft flex items-start gap-1.5 text-[15px]">
            <Icon name="calendar" className="mt-0.5 size-[18px]" />
            {when(room)}
          </span>
          {shared && (
            <span className="text-soft flex items-start gap-1.5 text-[15px]">
              <Icon name="bed" className="mt-0.5 size-[18px]" />
              {shared}
            </span>
          )}
        </span>
        <span className="mx-3 mb-2 flex items-center gap-2.5 border-t border-[#f3e4dc] pt-3 text-[15px] font-bold">
          <Avatar
            person={{
              id: room.owner_id,
              first_name: room.owner_name,
              photo_path: room.owner_photo,
              is_demo: room.is_demo,
            }}
            className="size-9 text-center text-base"
          />
          <span className="min-w-0 truncate">
            {room.owner_name}, {room.owner_age} <VerifiedMark kind={room.owner_verified} />
          </span>
          {(room.is_match || room.my_request) && (
            <span className="text-brand-deep ml-auto flex-none">{room.is_match ? 'You matched' : 'You asked'}</span>
          )}
        </span>
      </Link>
      <span className="absolute top-4 right-4">
        <SaveRoomButton room={room} onMessage={onMessage} />
      </span>
    </motion.li>
  )
}

type GridProps = { rooms: Room[] } & Pick<Props, 'areas' | 'place' | 'onMessage'>

export function RoomGrid({ rooms, areas, place, onMessage }: GridProps) {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
      {rooms.map((room, index) => (
        <RoomCard key={room.id} room={room} areas={areas} place={place} index={index} onMessage={onMessage} />
      ))}
    </ul>
  )
}
