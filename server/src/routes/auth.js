import { Router } from 'express'
import jwt from 'jsonwebtoken'
import rateLimit from 'express-rate-limit'
import Admin from '../models/Admin.js'
import { requireAdmin } from '../middleware/auth.js'

const router = Router()

// Slows down password guessing: 10 tries per 15 minutes per IP
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Please wait 15 minutes and try again.' },
})

router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase()
    const password = String(req.body?.password || '')
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' })

    const admin = await Admin.findOne({ email })
    const ok = admin && (await admin.checkPassword(password))
    if (!ok) return res.status(401).json({ message: 'Incorrect email or password.' })

    const token = jwt.sign({ id: admin._id.toString(), email: admin.email }, process.env.JWT_SECRET, { expiresIn: '7d' })
    res.json({ token, email: admin.email })
  } catch (err) {
    next(err)
  }
})

// Lets the admin panel check that a saved login is still valid
router.get('/me', requireAdmin, (req, res) => res.json({ email: req.admin.email }))

// Change password from the Settings page
router.put('/password', requireAdmin, loginLimiter, async (req, res, next) => {
  try {
    const current = String(req.body?.currentPassword || '')
    const next_ = String(req.body?.newPassword || '')
    if (next_.length < 8) return res.status(400).json({ message: 'The new password must have at least 8 characters.' })
    const admin = await Admin.findById(req.admin.id)
    if (!admin || !(await admin.checkPassword(current))) return res.status(400).json({ message: 'Your current password is not correct.' })
    admin.passwordHash = await Admin.hashPassword(next_)
    await admin.save()
    res.json({ ok: true })
  } catch (err) {
    next(err)
  }
})

export default router
