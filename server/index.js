// Entry file for Vercel (Vercel looks for a file here that uses Express).
// It wraps the real API from src/index.js. On your computer, keep using `npm run dev`.
import express from 'express'
import api from './src/index.js'

const app = express()
app.set('trust proxy', 1)
app.use(api)

export default app
