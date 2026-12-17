import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import multer from 'multer'
import authRoutes from './routes/auth.js'
import vehicleRoutes from './routes/vehicles.js'
import bookingRoutes from './routes/bookings.js'
import statsRoutes from './routes/stats.js'
import requestRoutes from './routes/requests.js'

export function createApp() {
  const app = express()
  app.set('trust proxy', 1) // needed for correct IPs behind hosts like Render / Railway

  // Only the website addresses listed in CLIENT_URL may call the API (comma-separated)
  const allowed = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',').map((s) => s.trim()).filter(Boolean)

  app.use(helmet())
  app.use(cors({
    origin: (origin, cb) => cb(null, !origin || allowed.includes(origin)),
  }))
  app.use(express.json({ limit: '100kb' }))

  app.get('/api/health', (_req, res) => res.json({ ok: true }))
  app.use('/api/auth', authRoutes)
  app.use('/api/vehicles', vehicleRoutes)
  app.use('/api/bookings', bookingRoutes)
  app.use('/api/booking-requests', requestRoutes) // public: the website's booking form
  app.use('/api/admin', statsRoutes) // /api/admin/stats and /api/admin/customers

  app.use((_req, res) => res.status(404).json({ message: 'Not found.' }))

  // One place that turns errors into friendly JSON messages
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError) {
      const msg =
        err.code === 'LIMIT_FILE_SIZE' ? 'A photo is too large. Please use photos under 5 MB each.'
          : err.code === 'LIMIT_FILE_COUNT' || (err.code === 'LIMIT_UNEXPECTED_FILE' && ['images', 'image'].includes(err.field))
            ? 'You can add up to 10 photos per vehicle.'
            : err.field && err.field.includes(' ') ? err.field : 'Only JPG, PNG or WEBP photos are allowed.'
      return res.status(400).json({ message: msg })
    }
    if (err?.name === 'ValidationError') return res.status(400).json({ message: err.message })
    console.error(err)
    res.status(500).json({ message: 'Something went wrong on the server. Please try again.' })
  })

  return app
}
