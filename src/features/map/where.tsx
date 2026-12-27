import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Icon } from '../../components/icon'
import type { Area } from '../profile/api'
import type { Room } from '../rooms/api'
import { distanceLine } from '../rooms/words'
import { nearest, showKm } from './geo'
import { placeKinds, usePlaces, type Place, type PlaceKind } from './places'
import './map.css'
import { spotsOf } from './spots'

const PlaceMap = lazy(() => import('./place-map'))

/** True once the element has been close to the screen, so a map that nobody scrolls to is never loaded. */
function useSeen() {
  const element = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && setSeen(true), {
      rootMargin: '200px',
    })
    observer.observe(element.current!)
    return () => observer.disconnect()
  }, [])
  return [element, seen] as const
}

const FAR = { metro: 6, college: 12, office: 15 } satisfies Record<PlaceKind, number>

/** The part of a room's page with the map, what is nearby, and how far it is from the viewer's own place. */
export function Where({ room, areas, mine }: { room: Room; areas: Area[]; mine?: Place }) {
  const places = usePlaces().data
  const [box, seen] = useSeen()
  const spots = spotsOf(room, areas)
  const here = room.kind === 'have' ? spots[0] : undefined
  const distance = room.is_mine ? undefined : distanceLine(room, mine)

  const around = here && places ? nearestOfEach(here, places) : []
  const nearby = around.flatMap(({ found }) => found.map(({ place }) => place))
  const areasNear = here
    ? nearest(
        here,
        areas.filter((area) => !room.area_ids.includes(area.id)),
        3,
        8,
      )
    : []

  return (
    <section aria-label="Where it is" className="grid gap-5 rounded-[30px] bg-white p-6 sm:p-7">
      <div>
        <h2 className="text-xl">{here ? 'Where it is' : 'Where they’re looking'}</h2>
        {distance && (
          <p className="mt-1.5 flex items-center gap-2 font-semibold">
            <Icon name="pin" className="text-brand size-5" />
            {distance}
          </p>
        )}
      </div>
      <div ref={box} className="min-h-[320px] rounded-[22px] bg-[#fbeee6]">
        {seen && spots.length > 0 && (!here || places) && (
          <Suspense>
            <PlaceMap
              label={here ? 'Map of the area around the room' : 'Map of the areas they chose'}
              spots={spots}
              radius={room.lat !== null ? 0.4 : 1.2}
              nearby={nearby}
              mine={mine}
            />
          </Suspense>
        )}
      </div>
      {here && (
        <p className="text-soft text-[15px]">
          {room.lat !== null
            ? 'The room is somewhere inside the circle. The exact address is between you and the owner.'
            : 'The circle is the middle of the area. The owner didn’t say where in it the room is.'}
        </p>
      )}
      {around.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2">
          {around.map(({ kind, found }) => (
            <div key={kind}>
              <h3 className="mb-2 flex items-center gap-2 text-[17px]">
                <Icon name={placeKinds[kind].icon} className="text-brand size-5" />
                {placeKinds[kind].many}
              </h3>
              <ul className="grid gap-1.5 text-[15px]">
                {found.map(({ place, distance: away }) => (
                  <li key={place.id} className="flex items-start gap-2.5">
                    <span aria-hidden="true" className={`map-dot map-dot-${kind} -my-0.5 flex-none`}>
                      {place.number}
                    </span>
                    <span className="min-w-0 break-words">{place.name}</span>
                    <span className="text-soft ml-auto flex-none">{showKm(away)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {areasNear.length > 0 && (
            <div>
              <h3 className="mb-2 flex items-center gap-2 text-[17px]">
                <Icon name="home" className="text-brand size-5" />
                Areas nearby
              </h3>
              <ul className="grid gap-1.5 text-[15px]">
                {areasNear.map(({ place, distance: away }) => (
                  <li key={place.id} className="flex gap-2.5">
                    <span className="min-w-0 break-words">{place.name}</span>
                    <span className="text-soft ml-auto flex-none">{showKm(away)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-soft text-[14.5px] sm:col-span-2">
            Distances are in a straight line. The way there is longer.
          </p>
        </div>
      )}
    </section>
  )
}

/** Up to three of each kind. The numbers are the same on the map and in the list. */
function nearestOfEach(here: { lat: number; lng: number }, places: Place[]) {
  const groups = (Object.keys(placeKinds) as PlaceKind[]).map((kind) => ({
    kind,
    found: nearest(
      here,
      places.filter((place) => place.kind === kind),
      3,
      FAR[kind],
    ),
  }))
  return groups
    .filter(({ found }) => found.length)
    .map(({ kind, found }, index, all) => {
      const before = all.slice(0, index).reduce((sum, one) => sum + one.found.length, 0)
      return {
        kind,
        found: found.map(({ place, distance }, n) => ({ distance, place: { ...place, number: before + n + 1 } })),
      }
    })
}
