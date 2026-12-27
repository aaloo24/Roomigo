import { expect, test } from 'vitest'
import { group, km, nearest, roundSpot, showKm } from './geo'

const saket = { lat: 28.5245, lng: 77.2066 }

test('distances', () => {
  expect(km({ lat: 28.5, lng: 77.2 }, { lat: 28.6, lng: 77.2 })).toBeCloseTo(11.1, 1)
  expect(km({ lat: 28.5, lng: 77.2 }, { lat: 28.5, lng: 77.3 })).toBeCloseTo(9.8, 1)
  expect(showKm(0.4)).toBe('Less than 1 km')
  expect(showKm(4.4)).toBe('About 4 km')
})

test('a pin is rounded to the grid of the database, and stays close', () => {
  expect(roundSpot({ lat: 28.51234, lng: 77.20456 })).toEqual({ lat: 28.512, lng: 77.205 })
  expect(km(saket, roundSpot(saket))).toBeLessThan(0.24)
  // Rounding again changes nothing.
  expect(roundSpot(roundSpot(saket))).toEqual(roundSpot(saket))
})

test('the nearest places come first', () => {
  const places = [0.3, 0.01, 0.05].map((step) => ({ name: `${step}`, lat: saket.lat + step, lng: saket.lng }))
  expect(nearest(saket, places, 2).map(({ place }) => place.name)).toEqual(['0.01', '0.05'])
  expect(nearest(saket, places, 5, 2)).toHaveLength(1)
})

test('pins that would cover each other become one', () => {
  const pins = [
    { x: 0, y: 0, item: 'a' },
    { x: 20, y: 5, item: 'b' },
    { x: 200, y: 0, item: 'c' },
  ]
  expect(group(pins, { x: 80, y: 40 }).map(({ items }) => items)).toEqual([['a', 'b'], ['c']])
})
