import 'dotenv/config'
import { createApp } from './app.js'
import { connectDB } from './config/db.js'
import { configureCloudinary } from './config/cloudinary.js'

const PORT = process.env.PORT || 5000
const onVercel = Boolean(process.env.VERCEL)

const secretOk = process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32
if (!secretOk) {
  console.error('✗ JWT_SECRET is missing or too short (use at least 32 random characters).')
  if (!onVercel) process.exit(1)
}

const cloudinaryReady = configureCloudinary()
const app = createApp()

if (onVercel) {
  // On Vercel the app runs as one serverless function: connect once, Mongoose waits for it before each query
  connectDB(process.env.MONGODB_URI).catch((err) => console.error('✗ Could not connect to MongoDB:', err.message))
} else {
  // On your computer (npm run dev): connect, then start listening
  connectDB(process.env.MONGODB_URI)
    .then(async () => {
      app.listen(PORT, () => console.log(`✓ API running on http://localhost:${PORT}`))
      // Folders dropped into server/vehicle-photos are added to the website automatically (only on your computer)
      if (cloudinaryReady) {
        const { startAutoImport } = await import('./utils/vehicleImport.js')
        startAutoImport()
      }
    })
    .catch((err) => {
      console.error('✗ Could not connect to MongoDB:', err.message)
      process.exit(1)
    })
}

export default app
