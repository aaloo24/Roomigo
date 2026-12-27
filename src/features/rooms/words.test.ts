import { expect, test } from 'vitest'
import type { Mine } from '../discover/explain'
import type { Area } from '../profile/api'
import type { Room } from './api'
import { compareWithSearch, distanceLine } from './words'

const areas = [
  { id: 1, zone: 'South', name: 'Saket' },
  { id: 2, zone: 'South', name: 'Kalkaji' },
  { id: 3, zone: 'Noida', name: 'Sector 62' },
] as Area[]
const mine = (flat_status: string) =>
  ({ preferences: { area_ids: [1], budget_min: 10000, budget_max: 15000, flat_status } }) as Mine
const room = (values: Partial<Room>) => ({ kind: 'have', area_ids: [1], rent: 15000, ...values }) as Room

test('a room is compared with the area and budget someone chose', () => {
  expect(compareWithSearch(room({}), mine('need'), areas)).toEqual({
    good: ['In Saket, which you chose', 'Within your budget'],
    talk: [],
  })
  expect(compareWithSearch(room({ area_ids: [2], rent: 16500 }), mine('need'), areas)).toEqual({
    good: ['Close to the areas you chose'],
    talk: ['₹1,500 over your budget'],
  })
  expect(compareWithSearch(room({ area_ids: [3] }), mine('need'), areas).talk).toEqual(['Not in the areas you chose'])
})

test('how far a room is', () => {
  const place = { id: 1, kind: 'college', name: 'Amity', lat: 28.5, lng: 77.3 } as const
  expect(distanceLine({ distance: 4.2 }, place)).toBe('About 4 km from Amity')
  expect(distanceLine({ distance: 0.3 }, place)).toBe('Less than 1 km from Amity')
  expect(distanceLine({ distance: 4.2 })).toBe('About 4 km from the areas you chose')
  expect(distanceLine({ distance: 0 })).toBeUndefined()
})

test('someone looking for a room is compared with the rent the owner asks for', () => {
  const seeker = (rent: number) => compareWithSearch(room({ kind: 'need', rent }), mine('have'), areas)
  expect(seeker(12000).good).toContain('Can pay the rent you ask for')
  expect(seeker(9000).talk).toEqual(['Wants to pay less than you ask for'])
})
