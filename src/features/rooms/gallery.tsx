import { useRef, useState } from 'react'
import { Icon } from '../../components/icon'
import type { Room } from './api'
import { RoomCover, RoomPhoto } from './room-photo'

const arrow =
  'btn absolute top-1/2 hidden size-12 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white shadow-[0_8px_20px_-8px_rgba(0,0,0,.5)] disabled:opacity-0 sm:grid hover:!-translate-y-1/2'

/** Photos to swipe through. Arrow buttons on larger screens. */
export function Gallery({ room }: { room: Room }) {
  const strip = useRef<HTMLUListElement>(null)
  const [current, setCurrent] = useState(0)
  const count = room.photos.length
  const box = 'relative overflow-hidden rounded-[30px] bg-white text-center text-9xl leading-none font-extrabold'
  if (!count) {
    return (
      <div className={`${box} aspect-[1.5] max-h-[440px] w-full`}>
        <RoomCover room={room} />
      </div>
    )
  }
  const go = (to: number) => {
    const element = strip.current!
    element.scrollTo({ left: to * element.clientWidth, behavior: 'smooth' })
  }
  return (
    <div className={box}>
      <ul
        ref={strip}
        tabIndex={0}
        aria-label={`${count === 1 ? '1 photo' : `${count} photos`} of ${room.title}`}
        onScroll={(event) => setCurrent(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
      >
        {room.photos.map((path, index) => (
          <li key={path} className="relative aspect-[1.33] w-full flex-none snap-center">
            <RoomPhoto path={path} alt={`Photo ${index + 1}`} />
          </li>
        ))}
      </ul>
      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            disabled={current === 0}
            onClick={() => go(current - 1)}
            className={`${arrow} left-3`}
          >
            <Icon name="left" />
          </button>
          <button
            type="button"
            aria-label="Next photo"
            disabled={current === count - 1}
            onClick={() => go(current + 1)}
            className={`${arrow} right-3`}
          >
            <Icon name="right" />
          </button>
          <span className="bg-night absolute right-3 bottom-3 rounded-full px-3 py-1.5 text-[14px] leading-tight font-bold text-white">
            {current + 1} of {count}
          </span>
        </>
      )}
    </div>
  )
}
