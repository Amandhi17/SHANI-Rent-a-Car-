import { Router } from 'express'
import mongoose from 'mongoose'
import Booking, { ACTIVE, STATUSES } from '../models/Booking.js'
import Vehicle from '../models/Vehicle.js'
import { requireAdmin } from '../middleware/auth.js'
import { parseDay, time } from '../utils/dates.js'
import { clashMessage, findClash } from '../utils/availability.js'
import { checkPhone } from '../utils/phone.js'

const router = Router()
router.use(requireAdmin) // every booking route is for the admin only

const bool = (v) => v === true || v === 'true' || v === 'on' || v === '1'

/** Reads only the allowed fields; returns friendly error messages. */
async function readFields(body, { partial = false, current = null } = {}) {
  const out = {}
  const errors = []
  const has = (k) => body[k] !== undefined

  if (!partial || has('customerName')) {
    const name = String(body.customerName ?? '').trim()
    if (!name) errors.push('Customer name is required.')
    else out.customerName = name.slice(0, 80)
  }
  if (has('phone')) {
    const raw = String(body.phone ?? '').trim()
    if (!raw) out.phone = '' // phone is optional for bookings added by the admin
    else {
      const r = checkPhone(raw)
      if (r.ok) out.phone = r.e164
      else errors.push(r.error)
    }
  }

  if (has('vehicleId')) {
    const id = String(body.vehicleId || '')
    if (id && mongoose.isValidObjectId(id)) {
      const v = await Vehicle.findById(id)
      if (!v) errors.push('That vehicle no longer exists.')
      else { out.vehicle = v._id ?? id; out.vehicleName = v.name }
    } else {
      out.vehicle = null
      out.vehicleName = String(body.vehicleName ?? '').trim().slice(0, 80)
    }
  }

  if (!partial || has('startDate')) {
    const d = parseDay(body.startDate)
    if (!d) errors.push('Please choose a pick-up date.')
    else out.startDate = d
  }
  if (!partial || has('endDate')) {
    const d = parseDay(body.endDate)
    if (!d) errors.push('Please choose a return date.')
    else out.endDate = d
  }
  const start = out.startDate ?? current?.startDate
  const end = out.endDate ?? current?.endDate
  if (start && end && time(end) < time(start)) errors.push('The return date cannot be before the pick-up date.')

  if (has('amount')) {
    // Accepts "13000", "13,000", "Rs. 13,000" or "LKR 13,000.00"
    const raw = String(body.amount).replace(/[,\s]/g, '')
    const match = raw.match(/\d+(\.\d+)?/)
    const n = raw === '' ? 0 : match ? Number(match[0]) : NaN
    if (!Number.isFinite(n) || n < 0) errors.push('Amount must be a number.')
    else out.amount = Math.round(n)
  }
  if (has('status')) {
    if (!STATUSES.includes(body.status)) errors.push(`Status must be one of: ${STATUSES.join(', ')}.`)
    else out.status = body.status
  }
  if (has('withDriver')) out.withDriver = bool(body.withDriver)
  if (has('notes')) out.notes = String(body.notes).trim().slice(0, 300)
  return { data: out, errors }
}

/** Waiting-for-confirmation requests, for the menu badge and the bell */
router.get('/summary', async (_req, res, next) => {
  try {
    const pending = (await Booking.find({ status: 'Pending' }).sort({ createdAt: -1 })).filter((b) => b.status === 'Pending')
    res.json({ pending: pending.length, latest: pending.slice(0, 5) })
  } catch (err) { next(err) }
})

router.get('/', async (req, res, next) => {
  try {
    const status = String(req.query.status || '')
    const q = String(req.query.q || '').trim().toLowerCase()
    let list = await Booking.find().sort({ startDate: -1, number: -1 })
    if (STATUSES.includes(status)) list = list.filter((b) => b.status === status)
    if (q) {
      list = list.filter((b) =>
        [b.customerName, b.phone, b.vehicleName, `bk-${b.number}`].some((f) => String(f || '').toLowerCase().includes(q)))
    }
    res.json(list)
  } catch (err) { next(err) }
})

router.post('/', async (req, res, next) => {
  try {
    const { data, errors } = await readFields(req.body)
    if (errors.length) return res.status(400).json({ message: errors.join(' ') })
    data.status ||= 'Pending' // new bookings wait for the owner's Confirm
    if (ACTIVE.includes(data.status)) {
      const clash = await findClash(data)
      if (clash) return res.status(409).json({ message: clashMessage(clash) })
    }
    const last = await Booking.findOne().sort({ number: -1 })
    data.number = last ? last.number + 1 : 1001
    const b = await Booking.create(data)
    res.status(201).json(b)
  } catch (err) { next(err) }
})

router.put('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Booking not found.' })
    const b = await Booking.findById(req.params.id)
    if (!b) return res.status(404).json({ message: 'Booking not found.' })
    const { data, errors } = await readFields(req.body, { partial: true, current: b })
    if (errors.length) return res.status(400).json({ message: errors.join(' ') })
    const next = { vehicle: data.vehicle !== undefined ? data.vehicle : b.vehicle, startDate: data.startDate ?? b.startDate, endDate: data.endDate ?? b.endDate, status: data.status ?? b.status }
    if (ACTIVE.includes(next.status)) {
      const clash = await findClash({ ...next, excludeId: b._id ?? b.id })
      if (clash) return res.status(409).json({ message: clashMessage(clash) })
    }
    if (data.status === 'Completed' && b.status !== 'Completed') data.returnedAt = new Date()
    if (data.status && data.status !== 'Completed') data.returnedAt = null
    b.set(data)
    await b.save()
    res.json(b)
  } catch (err) { next(err) }
})

/**
 * One-click actions used by the Bookings page:
 *   confirm → the vehicle is blocked on the website for those days
 *   return  → the vehicle is free again straight away
 *   cancel  → nothing is blocked
 */
const ACTIONS = {
  confirm: { from: ['Pending', 'Cancelled'], to: 'Confirmed' },
  return: { from: ACTIVE, to: 'Completed' },
  cancel: { from: ['Pending', 'Confirmed'], to: 'Cancelled' },
}
router.post('/:id/:action(confirm|return|cancel)', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Booking not found.' })
    const b = await Booking.findById(req.params.id)
    if (!b) return res.status(404).json({ message: 'Booking not found.' })
    const act = ACTIONS[req.params.action]
    if (!act.from.includes(b.status)) return res.status(400).json({ message: `This booking is “${b.status}”, so it can’t be changed that way.` })
    if (act.to === 'Confirmed') {
      const clash = await findClash({ vehicle: b.vehicle, startDate: b.startDate, endDate: b.endDate, excludeId: b._id ?? b.id })
      if (clash) return res.status(409).json({ message: clashMessage(clash) })
    }
    b.set({ status: act.to, returnedAt: act.to === 'Completed' ? new Date() : null })
    await b.save()
    res.json(b)
  } catch (err) { next(err) }
})

router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Booking not found.' })
    const b = await Booking.findByIdAndDelete(req.params.id)
    if (!b) return res.status(404).json({ message: 'Booking not found.' })
    res.json({ ok: true })
  } catch (err) { next(err) }
})

export default router
