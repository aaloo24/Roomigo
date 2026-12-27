export type Spot = { lat: number; lng: number }

/** In a straight line. The same sum as private.km in the database. */
export const km = (a: Spot, b: Spot) =>
  Math.hypot((a.lat - b.lat) * 111.2, (a.lng - b.lng) * 111.2 * Math.cos((a.lat * Math.PI) / 180))

/** How far apart pins can be. post_room rounds to the same grid of about 300 metres. */
const GRID = 0.003
const round = (value: number) => Number((Math.round(value / GRID) * GRID).toFixed(3))
/** Runs before a pin is sent, so the exact place never leaves the device. */
export const roundSpot = ({ lat, lng }: Spot): Spot => ({ lat: round(lat), lng: round(lng) })

/** Pins and areas are rough, so no digits after the point. */
export const showKm = (distance: number) => (distance < 1 ? 'Less than 1 km' : `About ${Math.round(distance)} km`)

export function nearest<T extends Spot>(from: Spot, all: T[], count: number, within = Infinity) {
  return all
    .map((place) => ({ place, distance: km(from, place) }))
    .filter(({ distance }) => distance <= within)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, count)
}

export type Group<T> = { x: number; y: number; items: T[] }

/** Puts pins together that would cover each other on the screen. "size" is a pin's width and height in pixels. */
export function group<T>(pins: { x: number; y: number; item: T }[], size: { x: number; y: number }): Group<T>[] {
  const groups: Group<T>[] = []
  for (const { x, y, item } of pins) {
    const near = groups.find((one) => Math.abs(one.x - x) < size.x && Math.abs(one.y - y) < size.y)
    if (near) near.items.push(item)
    else groups.push({ x, y, items: [item] })
  }
  return groups
}

/** The corners around some spots: west, south, east, north. */
export const around = (spots: Spot[]): [number, number, number, number] => [
  Math.min(...spots.map((spot) => spot.lng)),
  Math.min(...spots.map((spot) => spot.lat)),
  Math.max(...spots.map((spot) => spot.lng)),
  Math.max(...spots.map((spot) => spot.lat)),
]

/** A circle on the ground, as a shape the map can draw. */
export function circle({ lat, lng }: Spot, radiusKm: number) {
  const points = Array.from({ length: 49 }, (_, index) => {
    const angle = (index / 48) * 2 * Math.PI
    return [
      lng + (Math.cos(angle) * radiusKm) / (111.2 * Math.cos((lat * Math.PI) / 180)),
      lat + (Math.sin(angle) * radiusKm) / 111.2,
    ]
  })
  return { type: 'Feature' as const, properties: {}, geometry: { type: 'Polygon' as const, coordinates: [points] } }
}
