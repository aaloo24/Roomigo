import { describe, expect, it } from 'vitest'
import { showDay, showTime, showWhen } from './times'

const at = (day: number, hour = 9, minute = 24, year = 2026) => new Date(year, 11, day, hour, minute).toISOString()
const now = new Date(2026, 11, 27, 0, 30)

describe('message times', () => {
  it('uses the calendar day, not 24 hours', () => {
    expect(showDay(at(27, 0, 5), now)).toBe('Today')
    expect(showDay(at(26, 23, 59), now)).toBe('Yesterday')
    expect(showDay(at(25), now)).toBe('Friday')
  })
  it('shows a date after a week, with the year when it differs', () => {
    expect(showDay(at(20), now)).toBe('20 Dec')
    expect(showDay(at(20, 9, 0, 2025), now)).toBe('20 Dec 2025')
  })
  it('shows today’s chats with a time and older ones with a day', () => {
    expect(showTime(at(26)).replace(/\s/, ' ')).toBe('9:24 AM')
    expect(showWhen(at(27, 0, 5), now).replace(/\s/, ' ')).toBe('12:05 AM')
    expect(showWhen(at(26), now)).toBe('Yesterday')
  })
})
