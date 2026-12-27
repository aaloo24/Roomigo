import { expect, test } from 'vitest'
import { countRoomFilters, readFilters, writeFilters } from './filters'

test('filters survive a trip through the address', () => {
  const filters = readFilters(
    new URLSearchParams('kind=have&max=15000&type=private&nearby=1&with=ac&with=wifi&sort=cheap'),
  )
  expect(filters).toEqual({
    kind: 'have',
    maxRent: 15000,
    roomType: 'private',
    nearby: true,
    amenities: ['wifi', 'ac'],
    sort: 'cheap',
  })
  expect(readFilters(writeFilters(filters))).toEqual(filters)
  expect(countRoomFilters(filters)).toBe(5)
})

test('nonsense in the address means no filter', () => {
  const filters = readFilters(new URLSearchParams('kind=castle&max=-3&type=toString&with=pool&sort=x'))
  expect(filters).toEqual({ nearby: false, amenities: [], sort: 'best' })
  expect(writeFilters(filters).size).toBe(0)
})
