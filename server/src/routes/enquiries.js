import express, { Router } from 'express'
import mongoose from 'mongoose'
import rateLimit from 'express-rate-limit'
import Enquiry, { ENQUIRY_SOURCES, ENQUIRY_STATUSES } from '../models/Enquiry.js'
import Vehicle from '../models/Vehicle.js'
import Booking from '../models/Booking.js'
import { requireAdmin } from '../middleware/auth.js'

const router = Router()

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const date = (v) => {
  if (!v) return null
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? null : d
}
const allowedOrigins = () => (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean)

// Visitors can log at most 30 taps per 10 minutes each
const tapLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests.' },
})

/**
 * PUBLIC — the website calls this when a visitor taps a WhatsApp button.
 * It is sent as text/plain (navigator.sendBeacon), so the body is parsed here.
 */
router.post('/', tapLimiter, express.text({ type: '*/*', limit: '8kb' }), async (req, res, next) => {
  try {
    const origin = req.get('origin')
    if (origin && !allowedOrigins().includes(origin)) return res.status(403).json({ message: 'Not allowed.' })

    let body = req.body
    if (typeof body === 'string') {
      try { body = JSON.parse(body) } catch { return res.status(400).json({ message: 'Bad request.' }) }
    }
    if (!body || typeof body !== 'object') return res.status(400).json({ message: 'Bad request.' })
    if (!ENQUIRY_SOURCES.includes(body.source)) return res.status(400).json({ message: 'Bad request.' })

    const data = {
      source: body.source,
      vehicleName: str(body.vehicleName, 120),
      topic: str(body.topic, 120),
      customerName: str(body.customerName, 80),
      phone: str(body.phone, 30),
      pickupPlace: str(body.pickupPlace, 120),
      returnPlace: str(body.returnPlace, 120),
      pickupAt: date(body.pickupAt),
      returnAt: date(body.returnAt),
      withDriver: typeof body.withDriver === 'boolean' ? body.withDriver : null,
      notes: str(body.notes, 500),
      message: str(body.message, 2000),
    }
    // Link to the vehicle when the id is real; its saved name wins over what the browser sent
    if (body.vehicleId && mongoose.isValidObjectId(body.vehicleId)) {
      const v = await Vehicle.findById(body.vehicleId).select('name')
      if (v) { data.vehicle = v._id; data.vehicleName = v.name }
    }
    await Enquiry.create(data)
    // The website reads nothing back, but let the browser accept the reply from another address
    res.set('Cross-Origin-Resource-Policy', 'cross-origin')
    res.status(201).json({ ok: true })
  } catch (err) {
    next(err)
  }
})

// ── Everything below is for the admin only ──
router.use(requireAdmin)

const counts = async () => {
  const rows = await Enquiry.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }])
  const out = Object.fromEntries(ENQUIRY_STATUSES.map((s) => [s, 0]))
  rows.forEach((r) => { out[r._id] = r.n })
  out.All = ENQUIRY_STATUSES.reduce((a, s) => a + out[s], 0)
  return out
}

/** List with optional ?status= and ?q= (name, phone, vehicle, message) */
router.get('/', async (req, res, next) => {
  try {
    const filter = {}
    if (ENQUIRY_STATUSES.includes(req.query.status)) filter.status = req.query.status
    let list = await Enquiry.find(filter).sort({ createdAt: -1 }).limit(500)
    const q = String(req.query.q || '').trim().toLowerCase()
    if (q) {
      list = list.filter((e) =>
        [e.customerName, e.phone, e.vehicleName, e.topic, e.message, e.pickupPlace].some((x) => (x || '').toLowerCase().includes(q)))
    }
    res.json({ items: list, counts: await counts() })
  } catch (err) {
    next(err)
  }
})

/** Small summary for the menu badge and the bell */
router.get('/summary', async (_req, res, next) => {
  try {
    const latest = await Enquiry.find({ status: 'New' }).sort({ createdAt: -1 }).limit(5)
    res.json({ new: await Enquiry.countDocuments({ status: 'New' }), latest })
  } catch (err) {
    next(err)
  }
})

router.patch('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Enquiry not found.' })
    const e = await Enquiry.findById(req.params.id)
    if (!e) return res.status(404).json({ message: 'Enquiry not found.' })
    if (req.body.status !== undefined) {
      if (!ENQUIRY_STATUSES.includes(req.body.status)) return res.status(400).json({ message: 'Unknown status.' })
      e.status = req.body.status
    }
    if (req.body.booking !== undefined) {
      const id = String(req.body.booking || '')
      if (id && (!mongoose.isValidObjectId(id) || !(await Booking.exists({ _id: id })))) return res.status(400).json({ message: 'That booking does not exist.' })
      e.booking = id || null
    }
    await e.save()
    res.json(e)
  } catch (err) {
    next(err)
  }
})

router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Enquiry not found.' })
    const e = await Enquiry.findByIdAndDelete(req.params.id)
    if (!e) return res.status(404).json({ message: 'Enquiry not found.' })
    res.json({ ok: true })
  } catch (err) {
    next(err)
  }
})

export default router
