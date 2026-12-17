// Bookings store dates as midnight UTC of the calendar day (e.g. 2026-12-16T00:00:00Z),
// and "today" is worked out in Sri Lanka time so stats match the owner's calendar.
export const DAY = 24 * 60 * 60 * 1000
const TZ = process.env.TIMEZONE || 'Asia/Colombo'

export function parseDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const d = new Date(`${value}T00:00:00Z`)
  return Number.isNaN(d.getTime()) ? null : d
}

export function todayUTC() {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date()) // YYYY-MM-DD
  return Date.parse(`${ymd}T00:00:00Z`)
}

export const time = (d) => new Date(d).getTime()
