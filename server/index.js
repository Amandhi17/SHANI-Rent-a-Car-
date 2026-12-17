// Entry file for Vercel (Vercel looks for a file here that uses Express).
// It wraps the real API from src/index.js. On your computer, keep using `npm run dev`.
import express from 'express'
import api from './src/index.js'
import { ensureDB } from './src/config/db.js'

const app = express()
app.set('trust proxy', 1)

// Make sure the database is connected before any request that needs it
app.use(async (req, res, next) => {
  if (req.path === '/api/health') return next()
  try {
    await ensureDB()
    next()
  } catch (err) {
    console.error('✗ MongoDB:', err.message)
    res.status(503).json({ message: 'The database is not reachable right now. Please try again in a minute.' })
  }
})
app.use(api)

export default app
