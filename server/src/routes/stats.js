import { Router } from 'express'
import Booking, { ACTIVE, STATUSES } from '../models/Booking.js'
import { bookingCalendar } from '../utils/availability.js'
import Vehicle from '../models/Vehicle.js'
import { requireAdmin } from '../middleware/auth.js'
import { DAY, time, todayUTC } from '../utils/dates.js'

const router = Router()
router.use(requireAdmin)

const pct = (cur, prev) => (prev ? Math.round(((cur - prev) / prev) * 100) : null)
const customerKey = (b) => String(b.phone || '').replace(/\D/g, '').slice(-9) || String(b.customerName || '').trim().toLowerCase()
const sum = (list) => list.reduce((t, b) => t + (b.amount || 0), 0)

// ── Dashboard & reports numbers ──
router.get('/stats', async (req, res, next) => {
  try {
    const days = [7, 30, 90, 365].includes(Number(req.query.days)) ? Number(req.query.days) : 30
    const [vehicles, bookings, calendar] = await Promise.all([
      Vehicle.find().sort({ order: 1 }),
      Booking.find().sort({ startDate: -1 }),
      bookingCalendar(),
    ])
    const today = todayUTC()
    const start = today - (days - 1) * DAY
    const prevStart = start - days * DAY
    // Pending requests are not money yet
    const live = bookings.filter((b) => b.status !== 'Cancelled' && b.status !== 'Pending')
    const inPeriod = live.filter((b) => time(b.startDate) >= start && time(b.startDate) <= today)
    const inPrev = live.filter((b) => time(b.startDate) >= prevStart && time(b.startDate) < start)

    // Chart buckets: daily up to 30 days, weekly for 90 days, monthly-ish for a year
    const size = days <= 30 ? 1 : days === 90 ? 7 : 30
    const count = Math.ceil(days / size)
    const trend = Array.from({ length: count }, (_, i) => {
      const from = start + i * size * DAY
      const to = Math.min(from + size * DAY, today + DAY)
      const items = inPeriod.filter((b) => time(b.startDate) >= from && time(b.startDate) < to)
      return { date: new Date(from).toISOString().slice(0, 10), bookings: items.length, revenue: sum(items) }
    })

    const byVehicle = {}
    for (const b of inPeriod) {
      const k = b.vehicleName || 'Other'
      byVehicle[k] ||= { name: k, bookings: 0, revenue: 0 }
      byVehicle[k].bookings += 1
      byVehicle[k].revenue += b.amount || 0
    }
    const periodAll = bookings.filter((b) => time(b.startDate) >= start && time(b.startDate) <= today)
    const byStatus = STATUSES.map((s) => ({ status: s, count: periodAll.filter((b) => b.status === s).length }))

    const notStarted = (b) => b.status === 'Confirmed'
    const onTrip = (b) => ACTIVE.includes(b.status)
    const recent = [...bookings].sort((a, b) => time(b.createdAt) - time(a.createdAt)).slice(0, 5)

    res.json({
      days,
      totals: {
        vehicles: vehicles.length,
        availableVehicles: vehicles.filter((v) => v.available && !calendar.get(String(v._id ?? v.id))?.onRent).length,
        pending: bookings.filter((b) => b.status === 'Pending').length,
        activeBookings: bookings.filter((b) => onTrip(b)).length,
        customers: new Set(live.map(customerKey)).size,
        bookings: inPeriod.length,
        bookingsChange: pct(inPeriod.length, inPrev.length),
        revenue: sum(inPeriod),
        revenueChange: pct(sum(inPeriod), sum(inPrev)),
        cancelled: periodAll.filter((b) => b.status === 'Cancelled').length,
      },
      trend,
      topVehicles: Object.values(byVehicle).sort((a, b) => b.bookings - a.bookings || b.revenue - a.revenue).slice(0, 5),
      byStatus,
      today: {
        pickups: bookings.filter((b) => notStarted(b) && time(b.startDate) === today),
        returns: bookings.filter((b) => onTrip(b) && time(b.endDate) === today),
        tomorrow: bookings.filter((b) => notStarted(b) && time(b.startDate) === today + DAY),
      },
      recent,
    })
  } catch (err) { next(err) }
})

// ── Customers, built automatically from bookings ──
router.get('/customers', async (_req, res, next) => {
  try {
    const bookings = await Booking.find().sort({ startDate: -1 })
    const map = new Map()
    for (const b of bookings) {
      const k = customerKey(b)
      if (!k) continue
      if (!map.has(k)) map.set(k, { name: b.customerName, phone: b.phone || '', bookings: 0, spent: 0, lastDate: b.startDate, vehicles: new Set() })
      const c = map.get(k)
      c.bookings += 1
      if (b.status !== 'Cancelled') c.spent += b.amount || 0
      if (!c.phone && b.phone) c.phone = b.phone
      if (time(b.startDate) > time(c.lastDate)) c.lastDate = b.startDate
      if (b.vehicleName) c.vehicles.add(b.vehicleName)
    }
    res.json([...map.values()].map((c) => ({ ...c, vehicles: [...c.vehicles] })).sort((a, b) => time(b.lastDate) - time(a.lastDate)))
  } catch (err) { next(err) }
})

export default router
