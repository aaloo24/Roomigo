const dayOf = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()

/** Like 9:24 AM, in the reader's own time zone. */
export const showTime = (at: string) =>
  new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date(at))

export const isSameDay = (a: string, b: string) => dayOf(new Date(a)) === dayOf(new Date(b))

/** Today, Yesterday, a weekday in the last week, or a date. */
export function showDay(at: string, now = new Date()) {
  const date = new Date(at)
  const days = Math.round((dayOf(now) - dayOf(date)) / 86_400_000)
  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7) return new Intl.DateTimeFormat('en-IN', { weekday: 'long' }).format(date)
  const year = date.getFullYear() === now.getFullYear() ? undefined : 'numeric'
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year }).format(date)
}

/** For a list of chats: the time for today, otherwise the day. */
export const showWhen = (at: string, now = new Date()) =>
  isSameDay(at, now.toISOString()) ? showTime(at) : showDay(at, now)
