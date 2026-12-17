import { Router } from 'express'
import mongoose from 'mongoose'
import Vehicle, { CATEGORIES, FUELS, GEARS, MAX_IMAGES } from '../models/Vehicle.js'
import { isAdminRequest, requireAdmin } from '../middleware/auth.js'
import { uploadedFiles, uploadPhotos } from '../middleware/upload.js'
import { deleteImage, uploadImage } from '../config/cloudinary.js'
import { bookingCalendar } from '../utils/availability.js'
import { time, todayUTC } from '../utils/dates.js'

const router = Router()

const bool = (v) => v === true || v === 'true' || v === 'on' || v === '1'
const int = (v) => Number.parseInt(v, 10)

/** Reads only the allowed fields from a form, so nothing else can be written to the database. */
function readFields(body, { partial = false } = {}) {
  const out = {}
  const errors = []
  const has = (k) => body[k] !== undefined

  if (!partial || has('name')) {
    const name = String(body.name ?? '').trim()
    if (!name) errors.push('Vehicle name is required.')
    else if (name.length > 80) errors.push('Vehicle name is too long.')
    else out.name = name
  }
  if (has('category')) {
    // Optional (not used on the website any more)
    const c = String(body.category || '')
    if (c && !CATEGORIES.includes(c)) errors.push(`Category must be one of: ${CATEGORIES.join(', ')}.`)
    else out.category = c
  }
  if (!partial || has('seats')) {
    const seats = int(body.seats)
    if (!(seats >= 1 && seats <= 60)) errors.push('Seats must be between 1 and 60.')
    else out.seats = seats
  }
  if (has('gear')) {
    if (!GEARS.includes(body.gear)) errors.push('Gear must be Auto or Manual.')
    else out.gear = body.gear
  }
  if (has('fuel')) {
    if (!FUELS.includes(body.fuel)) errors.push(`Fuel must be one of: ${FUELS.join(', ')}.`)
    else out.fuel = body.fuel
  }
  if (has('ac')) out.ac = bool(body.ac)
  if (has('available')) out.available = bool(body.available)
  if (has('price')) out.price = String(body.price).trim().slice(0, 40)
  if (has('note')) out.note = String(body.note).trim().slice(0, 140)
  if (has('regNo')) out.regNo = String(body.regNo).trim().toUpperCase().replace(/\s+/g, ' ').slice(0, 20)
  if (has('order')) out.order = Number.isFinite(int(body.order)) ? int(body.order) : 0
  return { data: out, errors }
}

const validId = (id) => mongoose.isValidObjectId(id)

/** Current gallery of a saved vehicle (older vehicles only have `image`) */
function galleryOf(v) {
  const list = (v.images || []).map((i) => ({ url: i.url, publicId: i.publicId || '' })).filter((i) => i.url)
  if (!list.length && v.image?.url) list.push({ url: v.image.url, publicId: v.image.publicId || '' })
  return list
}

/** Uploads every file; if one fails, the ones already uploaded are removed again */
async function uploadAll(files) {
  const results = await Promise.allSettled(files.map((f) => uploadImage(f.buffer)))
  const ok = results.filter((r) => r.status === 'fulfilled').map((r) => r.value)
  const failed = results.find((r) => r.status === 'rejected')
  if (failed) {
    await Promise.all(ok.map((i) => deleteImage(i.publicId)))
    throw failed.reason
  }
  return ok
}

const withCover = (images) => ({ images, image: images[0] || { url: '', publicId: '' } })

/**
 * Builds the new gallery from the form's "imageLayout": a JSON list where each item is
 * { keep: "<url of a saved photo>" } or { new: <index of an uploaded file> }. Its order is the
 * gallery order, so the first item becomes the cover photo.
 */
function parseLayout(raw, current, uploadedCount) {
  let layout
  try { layout = JSON.parse(raw) } catch { return { error: 'The photo list could not be read. Please try again.' } }
  if (!Array.isArray(layout)) return { error: 'The photo list could not be read. Please try again.' }
  const byUrl = new Map(current.map((i) => [i.url, i]))
  const plan = []
  const used = new Set()
  for (const item of layout) {
    if (item && typeof item.keep === 'string' && byUrl.has(item.keep) && !used.has('k' + item.keep)) {
      used.add('k' + item.keep); plan.push({ keep: byUrl.get(item.keep) })
    } else if (item && Number.isInteger(item.new) && item.new >= 0 && item.new < uploadedCount && !used.has('n' + item.new)) {
      used.add('n' + item.new); plan.push({ new: item.new })
    }
  }
  // Any uploaded file missing from the list is added at the end
  for (let k = 0; k < uploadedCount; k++) if (!used.has('n' + k)) plan.push({ new: k })
  return { plan }
}

// ── Public: list vehicles for the website ──
router.get('/', async (req, res, next) => {
  try {
    const [vehicles, calendar] = await Promise.all([Vehicle.find().sort({ order: 1, createdAt: 1 }), bookingCalendar()])
    const admin = isAdminRequest(req)
    const today = todayUTC()
    res.json(vehicles.map((v) => {
      const out = v.toJSON()
      const c = calendar.get(String(out.id)) || { onRent: null, periods: [] }
      // Confirmed days coming up (dates only — no customer details)
      out.bookedDates = c.periods.slice(0, 6).map((p) => ({ from: p.from, to: p.to }))
      if (admin) {
        out.onRent = c.onRent // the "Available" switch keeps its own manual value
        return out
      }
      delete out.regNo // visitors never see number plates
      if (c.onRent) {
        out.available = false
        if (time(c.onRent.until) >= today) out.bookedUntil = c.onRent.until
      }
      return out
    }))
  } catch (err) {
    next(err)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(404).json({ message: 'Vehicle not found.' })
    const v = await Vehicle.findById(req.params.id)
    if (!v) return res.status(404).json({ message: 'Vehicle not found.' })
    res.json(v)
  } catch (err) {
    next(err)
  }
})

// ── Admin only ──
router.post('/', requireAdmin, uploadPhotos, async (req, res, next) => {
  try {
    const { data, errors } = readFields(req.body)
    if (errors.length) return res.status(400).json({ message: errors.join(' ') })
    if (data.order === undefined) {
      // New vehicles go to the end of the list on the website
      const last = await Vehicle.findOne().sort({ order: -1 }).select('order')
      data.order = (last?.order ?? -1) + 1
    }
    const files = uploadedFiles(req)
    if (files.length > MAX_IMAGES) return res.status(400).json({ message: `You can add up to ${MAX_IMAGES} photos per vehicle.` })
    let order = files.map((_f, k) => ({ new: k }))
    if (req.body.imageLayout) {
      const { plan, error } = parseLayout(req.body.imageLayout, [], files.length)
      if (error) return res.status(400).json({ message: error })
      order = plan
    }
    const uploaded = await uploadAll(files)
    Object.assign(data, withCover(order.map((p) => uploaded[p.new])))
    let v
    try {
      v = await Vehicle.create(data)
    } catch (err) {
      await Promise.all(uploaded.map((i) => deleteImage(i.publicId)))
      throw err
    }
    res.status(201).json(v)
  } catch (err) {
    next(err)
  }
})

router.put('/:id', requireAdmin, uploadPhotos, async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(404).json({ message: 'Vehicle not found.' })
    const v = await Vehicle.findById(req.params.id)
    if (!v) return res.status(404).json({ message: 'Vehicle not found.' })

    const { data, errors } = readFields(req.body, { partial: true })
    if (errors.length) return res.status(400).json({ message: errors.join(' ') })

    const current = galleryOf(v)
    const files = uploadedFiles(req)
    let plan = null
    if (req.body.imageLayout !== undefined) {
      const parsed = parseLayout(req.body.imageLayout, current, files.length)
      if (parsed.error) return res.status(400).json({ message: parsed.error })
      plan = parsed.plan
    } else if (files.length) {
      plan = [...current.map((keep) => ({ keep })), ...files.map((_f, k) => ({ new: k }))] // add to the end
    } else if (bool(req.body.removeImage)) {
      plan = []
    }
    if (plan && plan.length > MAX_IMAGES) return res.status(400).json({ message: `You can add up to ${MAX_IMAGES} photos per vehicle.` })

    let removed = []
    let uploaded = []
    if (plan) {
      uploaded = await uploadAll(files)
      const next = plan.map((p) => (p.keep ? p.keep : uploaded[p.new]))
      const keptUrls = new Set(next.map((i) => i.url))
      removed = current.filter((i) => !keptUrls.has(i.url))
      Object.assign(data, withCover(next))
    }

    v.set(data)
    try {
      await v.save()
    } catch (err) {
      await Promise.all(uploaded.map((i) => deleteImage(i.publicId)))
      throw err
    }
    await Promise.all(removed.map((i) => deleteImage(i.publicId)))
    res.json(v)
  } catch (err) {
    next(err)
  }
})

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(404).json({ message: 'Vehicle not found.' })
    const v = await Vehicle.findByIdAndDelete(req.params.id)
    if (!v) return res.status(404).json({ message: 'Vehicle not found.' })
    await Promise.all(galleryOf(v).map((i) => deleteImage(i.publicId)))
    res.json({ ok: true })
  } catch (err) {
    next(err)
  }
})

export default router
