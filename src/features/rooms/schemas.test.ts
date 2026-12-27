import { expect, test } from 'vitest'
import { addYears, todayInIndia } from '../../lib/dates'
import { roomSchema } from './schemas'

const today = todayInIndia()
const filled = {
  kind: 'have',
  title: ' Sunny room ',
  description: ' ',
  rent: '₹12,000',
  deposit: '24,000',
  area: '3',
  areas: ['4', '5'],
  roomType: 'private',
  occupancy: '3',
  openTo: ['woman'],
  moveIn: today,
  amenities: ['wifi'],
}
const problems = (values: object, earlier?: string) =>
  roomSchema(earlier)
    .safeParse(values)
    .error?.issues.map((issue) => issue.path[0])

test('a flat keeps its details', () => {
  expect(roomSchema().parse(filled)).toMatchObject({
    title: 'Sunny room',
    description: null,
    rent: 12000,
    deposit: 24000,
    areaIds: [3],
    roomType: 'private',
    occupancy: 3,
  })
  expect(problems({ ...filled, area: null, roomType: null, occupancy: null })).toEqual([
    'area',
    'roomType',
    'occupancy',
  ])
})

test('someone without a flat gives areas, and flat answers are dropped', () => {
  expect(roomSchema().parse({ ...filled, kind: 'need' })).toMatchObject({
    areaIds: [4, 5],
    deposit: null,
    roomType: null,
    occupancy: null,
  })
  expect(roomSchema().parse({ ...filled, kind: 'together' })).toMatchObject({ occupancy: 3, roomType: null })
  expect(problems({ ...filled, kind: 'need', areas: [], occupancy: null })).toEqual(['areas'])
})

test('no deposit and an unknown deposit are different', () => {
  expect(roomSchema().parse({ ...filled, deposit: '0' }).deposit).toBe(0)
  expect(roomSchema().parse({ ...filled, deposit: '' }).deposit).toBeNull()
  expect(problems({ ...filled, deposit: 'two months' })).toEqual(['deposit'])
})

test('a date that has passed is only fine when it was already saved', () => {
  const past = addYears(today, -1)
  expect(problems({ ...filled, moveIn: past })).toEqual(['moveIn'])
  expect(problems({ ...filled, moveIn: past }, past)).toBeUndefined()
})
