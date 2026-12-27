import type { Alert } from './api'

export const count = (value: number) => value.toLocaleString('en-IN')

export const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : '–')

/** 45 minutes, 5 hours, 3 days. */
export function duration(hours: number | null) {
  if (hours === null) return '–'
  const [value, unit] = hours < 1 ? [hours * 60, 'minute'] : hours < 48 ? [hours, 'hour'] : [hours / 24, 'day']
  const rounded = Math.round(value)
  return `${rounded} ${unit}${rounded === 1 ? '' : 's'}`
}

/** "few": too small a group to say anything. */
export function judge({ part, whole, lowest, few }: Alert): 'few' | 'low' | 'fine' {
  if (!whole || whole < few) return 'few'
  return ((part ?? 0) / whole) * 100 < lowest ? 'low' : 'fine'
}

/** The top of a chart: a round number at or above the highest value, whose half is a whole number too. */
export function topOf(values: number[]) {
  const highest = Math.max(2, ...values)
  const size = 10 ** Math.floor(Math.log10(highest))
  return [2, 4, 6, 10, 20].map((step) => (step * size) / (size === 1 ? 1 : 2)).find((top) => top >= highest)!
}
