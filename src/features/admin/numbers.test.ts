import { expect, test } from 'vitest'
import { duration, judge, percent, topOf } from './numbers'

test('an alert needs enough people, and a rate under the limit', () => {
  const rule = { metric: 'match', lowest: 10, few: 20 } as const
  expect(judge({ ...rule, part: 0, whole: 19 })).toBe('few')
  expect(judge({ ...rule, part: null, whole: null })).toBe('few')
  expect(judge({ ...rule, part: 1, whole: 20 })).toBe('low')
  expect(judge({ ...rule, part: 2, whole: 20 })).toBe('fine') // exactly 10% is not below 10%
})

test('a share of nobody is not 0%', () => {
  expect(percent(0, 0)).toBe('–')
  expect(percent(1, 3)).toBe('33%')
})

test('durations use a unit people can picture', () => {
  expect([null, 0.5, 1, 30, 72].map(duration)).toEqual(['–', '30 minutes', '1 hour', '30 hours', '3 days'])
})

test('charts end at a round number with a whole half', () => {
  expect([[], [1], [3], [7], [11], [34], [99], [101], [2600]].map(topOf)).toEqual([2, 2, 4, 10, 20, 50, 100, 200, 3000])
  for (let highest = 0; highest < 3000; highest++) {
    const top = topOf([highest])
    expect(top).toBeGreaterThanOrEqual(highest)
    expect(Number.isInteger(top / 2)).toBe(true)
  }
})
