import { LngLatBounds, Marker, type Map } from 'maplibre-gl'
import { useEffect, useEffectEvent, useState } from 'react'
import { Link } from 'react-router'
import { Icon } from '../../components/icon'
import type { Area } from '../profile/api'
import type { Room } from '../rooms/api'
import { kinds } from '../rooms/options'
import { RoomCover } from '../rooms/room-photo'
import { areaNames, distanceLine, rupees } from '../rooms/words'
import { around, group, type Spot } from './geo'
import { MapView } from './map-view'
import { pinElement } from './pin-element'
import type { Place } from './places'
import { spotsOf } from './spots'

const PIN = { x: 84, y: 40 }
const CLOSEST = 15

type Props = { rooms: Room[]; areas: Area[]; place?: Place }
type Pin = { room: Room; spot: Spot }

const bringUp = (list: HTMLElement | null) => list?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })

/** All rooms of the feed as rent labels. Labels that would cover each other become one with a number. */
export default function RoomsMap({ rooms, areas, place }: Props) {
  const [map, setMap] = useState<Map>()
  const [open, setOpen] = useState<string[]>([])
  const pins: Pin[] = rooms.flatMap((room) => {
    const spot = spotsOf(room, areas)[0]
    return spot ? [{ room, spot }] : []
  })
  const shown = rooms.filter((room) => open.includes(room.id))

  const choose = (chosen: Pin[]) => {
    const [west, south, east, north] = around(chosen.map((pin) => pin.spot))
    const isOneSpot = east - west < 0.002 && north - south < 0.002
    if (isOneSpot || map!.getZoom() >= CLOSEST - 0.5) return setOpen(chosen.map((pin) => pin.room.id))
    setOpen([])
    map!.fitBounds([west, south, east, north], { padding: 90, maxZoom: CLOSEST })
  }

  const draw = useEffectEvent((on: Map) => {
    const onScreen = pins.map((pin) => ({ ...on.project(pin.spot), item: pin }))
    return group(onScreen, PIN).map(({ items }) => {
      const [first] = items as [Pin]
      const element = pinElement(
        items.length > 1 ? `${items.length} here` : rupees(first.room.rent),
        items.length > 1
          ? `${items.length} rooms around ${areaNames(first.room, areas)}`
          : `${kinds[first.room.kind].chip}, ${rupees(first.room.rent)}, ${first.room.title}`,
        items.length === 1 && first.room.kind !== 'have' ? 'person' : 'room',
      )
      element.addEventListener('click', (event) => {
        event.stopPropagation()
        choose(items)
      })
      const middle = {
        lat: items.reduce((sum, pin) => sum + pin.spot.lat, 0) / items.length,
        lng: items.reduce((sum, pin) => sum + pin.spot.lng, 0) / items.length,
      }
      return new Marker({ element, anchor: 'bottom' }).setLngLat(middle).addTo(on)
    })
  })

  useEffect(() => {
    if (!map) return
    let markers = draw(map)
    const again = () => {
      markers.forEach((marker) => marker.remove())
      markers = draw(map)
    }
    const close = () => setOpen([])
    map.on('zoomend', again)
    map.on('click', close)
    return () => {
      map.off('zoomend', again)
      map.off('click', close)
      markers.forEach((marker) => marker.remove())
    }
  }, [map, rooms, areas])

  useEffect(() => {
    if (!map || !place) return
    const marker = new Marker({ element: pinElement(place.name, undefined, 'place'), anchor: 'bottom' })
      .setLngLat(place)
      .addTo(map)
    return () => void marker.remove()
  }, [map, place])

  const everything = [...pins.map((pin) => pin.spot), ...(place ? [place] : [])]
  return (
    <div className="relative">
      <MapView
        label={`Map with ${pins.length} ${pins.length === 1 ? 'listing' : 'listings'}`}
        start={{
          bounds: new LngLatBounds(around(everything.length ? everything : areas)),
          fitBoundsOptions: { padding: 70, maxZoom: 13 },
          maxZoom: 16,
        }}
        onReady={setMap}
        className="h-[clamp(420px,calc(100dvh-330px),720px)] rounded-[30px] shadow-[0_22px_40px_-24px_rgba(120,60,30,.45)]"
      />
      {shown.length > 0 && (
        <ul
          // On a phone the bottom of the map can be below the screen.
          ref={bringUp}
          key={open.join()}
          aria-label="Chosen on the map"
          className="absolute scroll-mb-24 inset-x-0 bottom-0 flex gap-3 overflow-x-auto p-3 pb-9 [scrollbar-width:none]"
        >
          {shown.map((room) => (
            <li key={room.id} className="w-[min(320px,82%)] flex-none">
              <Link
                to={`/rooms/${room.id}`}
                className="btn flex h-full gap-3 rounded-[24px] bg-white p-2 shadow-[0_18px_34px_-14px_rgba(120,60,30,.5)]"
              >
                <span className="relative block w-24 flex-none overflow-hidden rounded-[17px] text-center text-5xl leading-[96px] font-extrabold">
                  <RoomCover room={room} />
                </span>
                <span className="grid min-w-0 content-center gap-0.5 py-1.5 pr-2 text-[15px]">
                  <b className="text-lg leading-tight font-extrabold">{rupees(room.rent)}</b>
                  <span className="line-clamp-2 leading-snug font-bold break-words">{room.title}</span>
                  <span className="text-soft truncate">{distanceLine(room, place) ?? areaNames(room, areas)}</span>
                  <span className="text-good-ink font-bold">
                    {room.score}% match{room.is_demo && ' · Sample'}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {shown.length > 0 && (
        <button
          type="button"
          onClick={() => setOpen([])}
          aria-label="Close the chosen ones"
          className="btn absolute top-3 left-3 grid size-11 cursor-pointer place-items-center rounded-full bg-white shadow-[0_8px_20px_-8px_rgba(140,70,30,.55)]"
        >
          <Icon name="x" className="size-5" />
        </button>
      )}
    </div>
  )
}
