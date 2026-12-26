import { expect, test } from 'vitest'
import { addYears, ageOn, todayInIndia } from './dates'

test('uses the day in India, not the day in London', () => {
  expect(todayInIndia(new Date('2026-12-26T19:00:00Z'))).toBe('2026-12-27')
})

test('works out the age around a birthday', () => {
  expect(ageOn('2026-12-26', '2008-12-26')).toBe(18)
  expect(ageOn('2026-12-26', '2008-12-27')).toBe(17)
  expect(ageOn('2027-02-28', '2008-02-29')).toBe(18)
  expect(ageOn('2027-03-01', '2008-02-29')).toBe(19)
})

test('moves a leap day to 28 February', () => {
  expect(addYears('2028-02-29', -18)).toBe('2010-02-28')
  expect(addYears('2026-12-26', 1)).toBe('2027-12-26')
})
