import type { Area } from '../profile/api'
import type { Room } from '../rooms/api'
import type { Spot } from './geo'

/** Where a room is drawn: its pin, or the middle of its areas. */
export function spotsOf(room: Pick<Room, 'lat' | 'lng' | 'area_ids'>, areas: Area[]): Spot[] {
  if (room.lat !== null && room.lng !== null) return [{ lat: room.lat, lng: room.lng }]
  return areas.filter((area) => room.area_ids.includes(area.id))
}
