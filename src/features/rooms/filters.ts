import { amenities, kinds, roomTypes, sorts, type Amenity, type Kind } from './options'

export type RoomFilters = {
  kind?: Kind
  maxRent?: number
  roomType?: keyof typeof roomTypes
  nearby: boolean
  amenities: Amenity[]
  sort: keyof typeof sorts
}

const oneOf = <T extends string>(options: Record<T, unknown>, value: string | null) =>
  value !== null && Object.hasOwn(options, value) ? (value as T) : undefined

/** The filters live in the page's address, so going back from a room brings the same list. Unknown values are ignored. */
export function readFilters(address: URLSearchParams): RoomFilters {
  const maxRent = Number(address.get('max'))
  return {
    kind: oneOf(kinds, address.get('kind')),
    maxRent: Number.isInteger(maxRent) && maxRent >= 1000 && maxRent <= 200000 ? maxRent : undefined,
    roomType: oneOf(roomTypes, address.get('type')),
    nearby: address.has('nearby'),
    amenities: Object.keys(amenities).filter((name): name is Amenity => address.getAll('with').includes(name)),
    sort: oneOf(sorts, address.get('sort')) ?? 'best',
  }
}

export function writeFilters({ kind, maxRent, roomType, nearby, amenities, sort }: RoomFilters) {
  const address = new URLSearchParams()
  if (kind) address.set('kind', kind)
  if (maxRent) address.set('max', `${maxRent}`)
  if (roomType) address.set('type', roomType)
  if (nearby) address.set('nearby', '1')
  for (const name of amenities) address.append('with', name)
  if (sort !== 'best') address.set('sort', sort)
  return address
}

/** How many choices in the filter sheet are on. The kind has its own buttons, and sorting hides nobody. */
export const countRoomFilters = ({ maxRent, roomType, nearby, amenities }: RoomFilters) =>
  [maxRent, roomType, nearby].filter(Boolean).length + amenities.length
