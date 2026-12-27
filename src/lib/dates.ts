/** Today's date in India as YYYY-MM-DD, whatever the device's time zone. The database uses the same day. */
export const todayInIndia = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now)

/** Moves a YYYY-MM-DD date by whole years. 29 February becomes 28 February when there is no such day. */
export function addYears(date: string, years: number) {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number]
  const moved = new Date(Date.UTC(year + years, month - 1, day))
  if (moved.getUTCMonth() !== month - 1) moved.setUTCDate(0)
  return moved.toISOString().slice(0, 10)
}

export function ageOn(today: string, dateOfBirth: string) {
  const years = Number(today.slice(0, 4)) - Number(dateOfBirth.slice(0, 4))
  return today.slice(5) < dateOfBirth.slice(5) ? years - 1 : years
}

export const showDate = (date: string) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  )
