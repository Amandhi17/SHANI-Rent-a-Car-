import Booking, { ACTIVE } from '../models/Booking.js'
import { time, todayUTC } from './dates.js'

const fmt = (d) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' })

/**
 * For every vehicle: is it out on a confirmed booking right now (until it is marked returned),
 * and which confirmed periods are coming up. Pending and cancelled bookings never block a vehicle.
 */
export async function bookingCalendar() {
  const today = todayUTC()
  const list = (await Booking.find({ status: { $in: ACTIVE } }).sort({ startDate: 1 }))
    .filter((b) => ACTIVE.includes(b.status) && b.vehicle)
  const map = new Map()
  for (const b of list) {
    const k = String(b.vehicle)
    if (!map.has(k)) map.set(k, { onRent: null, periods: [] })
    const e = map.get(k)
    const start = time(b.startDate)
    const end = time(b.endDate)
    // Started and not marked returned yet (still Confirmed / In Progress) → the car is out
    if (start <= today && (!e.onRent || end > time(e.onRent.until))) {
      e.onRent = { until: b.endDate, bookingNo: `BK-${b.number}`, overdue: end < today }
    }
    if (end >= today) e.periods.push({ from: b.startDate, to: b.endDate })
  }
  return map
}

/** Another confirmed booking of the same vehicle whose days overlap, or null */
export async function findClash({ vehicle, startDate, endDate, excludeId }) {
  if (!vehicle) return null
  const s = time(startDate)
  const e = time(endDate)
  const list = await Booking.find({ vehicle, status: { $in: ACTIVE } }).sort({ startDate: 1 })
  return list.find((b) => String(b.vehicle) === String(vehicle) && ACTIVE.includes(b.status) &&
    String(b._id ?? b.id) !== String(excludeId || '') && time(b.startDate) <= e && s <= time(b.endDate)) || null
}

export const clashMessage = (b) =>
  `${b.vehicleName || 'This vehicle'} is already booked from ${fmt(b.startDate)} to ${fmt(b.endDate)} (#BK-${b.number}). ` +
  'Choose other dates, another vehicle, or mark that booking as returned first.'
