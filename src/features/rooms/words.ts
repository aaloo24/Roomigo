import { showDate, todayInIndia } from '../../lib/dates'
import type { Area } from '../profile/api'
import type { Mine } from '../discover/explain'
import { showKm } from '../map/geo'
import type { Place } from '../map/places'
import type { Room } from './api'
import { roomTypes } from './options'

export const rupees = (value: number) => `₹${value.toLocaleString('en-IN')}`

export const areaNames = (room: Room, areas: Area[]) =>
  areas
    .filter((area) => room.area_ids.includes(area.id))
    .map((area) => area.name)
    .join(', ')

export const when = (room: Room) => {
  const isNow = room.move_in <= todayInIndia()
  if (room.kind === 'have') return isNow ? 'Free now' : `Free from ${showDate(room.move_in)}`
  return isNow ? 'Wants to move soon' : `Wants to move on ${showDate(room.move_in)}`
}

/** The kind of room and how many share the flat, or how many are looking together. */
export function sharing({ kind, room_type, occupancy }: Room) {
  if (kind === 'have') return `${roomTypes[room_type as keyof typeof roomTypes]}, ${occupancy} people in the flat`
  return kind === 'together' ? `A flat for ${occupancy}` : undefined
}

/** How far it is from the person's own place, or from the areas they chose if they haven't set one. */
export function distanceLine({ distance }: Pick<Room, 'distance'>, place?: Place) {
  if (distance === null) return undefined
  if (place) return `${showKm(distance)} from ${place.name}`
  return distance < 1 ? undefined : `${showKm(distance)} from the areas you chose`
}

export const isNear = (room: Room, mine: Mine, areas: Area[]) => {
  const zones = areas.filter((area) => mine.preferences.area_ids.includes(area.id)).map((area) => area.zone)
  return areas.some((area) => room.area_ids.includes(area.id) && zones.includes(area.zone))
}

/** How the listing compares with what the signed-in person said they are looking for. */
export function compareWithSearch(room: Room, mine: Mine, areas: Area[]) {
  const { preferences } = mine
  const good: string[] = []
  const talk: string[] = []
  const same = areas.find((area) => room.area_ids.includes(area.id) && preferences.area_ids.includes(area.id))
  if (same) good.push(`In ${same.name}, which you chose`)
  else if (isNear(room, mine, areas)) good.push('Close to the areas you chose')
  else talk.push('Not in the areas you chose')

  // For someone with a flat, their "budget" is the rent they ask for.
  if (room.kind === 'have') {
    if (room.rent <= preferences.budget_max) good.push('Within your budget')
    else talk.push(`${rupees(room.rent - preferences.budget_max)} over your budget`)
  } else if (room.rent >= preferences.budget_min) {
    good.push(preferences.flat_status === 'have' ? 'Can pay the rent you ask for' : 'Similar budget')
  } else {
    talk.push(
      preferences.flat_status === 'have' ? 'Wants to pay less than you ask for' : 'Has a smaller budget than you',
    )
  }
  return { good, talk }
}
