import express, { Router } from 'express'
import mongoose from 'mongoose'
import rateLimit from 'express-rate-limit'
import Booking from '../models/Booking.js'
import Vehicle from '../models/Vehicle.js'
import { DAY, parseDay, todayUTC } from '../utils/dates.js'
import { checkPhone } from '../utils/phone.js'

/**
 * PUBLIC — the website's booking form sends the customer's request here.
 * It is saved as a Pending booking; the owner confirms it in the admin panel.
 */
const router = Router()
const TZ = process.env.TIMEZONE || 'Asia/Colombo'
const allowedOrigins = () => (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean)
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const localDay = (d) => parseDay(new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d)) // midnight UTC of the Sri Lankan date
const rateOf = (price) => Number(String(price || '').replace(/[^\d]/g, '')) || 0

// At most 8 requests per 10 minutes from one visitor
const limiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many booking requests. Please wait a few minutes or message us on WhatsApp.' },
})

router.post('/', limiter, express.text({ type: 'text/plain', limit: '8kb' }), async (req, res, next) => {
  try {
    const origin = req.get('origin')
    if (origin && !allowedOrigins().includes(origin)) return res.status(403).json({ message: 'Not allowed.' })
    let body = req.body
    if (typeof body === 'string') {
      try { body = JSON.parse(body) } catch { return res.status(400).json({ message: 'Bad request.' }) }
    }
    if (!body || typeof body !== 'object') return res.status(400).json({ message: 'Bad request.' })

    const customerName = str(body.name, 80)
    const phoneCheck = checkPhone(str(body.phone, 30))
    const phone = phoneCheck.ok ? phoneCheck.e164 : ''
    const pickupAt = new Date(body.pickupAt)
    const returnAt = new Date(body.returnAt)
    const errors = []
    if (customerName.length < 2) errors.push('Please enter your name.')
    if (!phoneCheck.ok) errors.push(phoneCheck.error)
    else if (!phoneCheck.mobile) errors.push('Please use a mobile number that has WhatsApp, so we can confirm your booking.')
    if (Number.isNaN(pickupAt.getTime()) || Number.isNaN(returnAt.getTime())) errors.push('Please choose your pick-up and return dates.')
    else {
      if (returnAt <= pickupAt) errors.push('The return time must be after the pick-up time.')
      if (localDay(pickupAt).getTime() < todayUTC() - DAY) errors.push('The pick-up date is in the past.')
    }
    if (errors.length) return res.status(400).json({ message: errors.join(' ') })

    let vehicle = null
    if (body.vehicleId && mongoose.isValidObjectId(body.vehicleId)) vehicle = await Vehicle.findById(body.vehicleId)

    const startDate = localDay(pickupAt)
    const endDate = localDay(returnAt)
    const days = Math.max(1, Math.round((endDate - startDate) / DAY))
    const last = await Booking.findOne().sort({ number: -1 })
    const b = await Booking.create({
      number: last ? last.number + 1 : 1001,
      customerName,
      phone,
      vehicle: vehicle?._id ?? null,
      vehicleName: vehicle?.name || '',
      startDate,
      endDate,
      pickupAt,
      returnAt,
      pickupPlace: str(body.pickupPlace, 120),
      returnPlace: str(body.returnPlace, 120),
      withDriver: body.withDriver === true,
      notes: str(body.notes, 300),
      amount: rateOf(vehicle?.price) * days, // estimate from the daily rate; the owner can change it
      status: 'Pending',
      source: 'website',
    })
    res.set('Cross-Origin-Resource-Policy', 'cross-origin')
    res.status(201).json({ bookingNo: `BK-${b.number}` })
  } catch (err) {
    next(err)
  }
})

export default router
