import mongoose from 'mongoose'

export async function connectDB(uri) {
  if (!uri) throw new Error('MONGODB_URI is missing. Add it to server/.env')
  mongoose.set('strictQuery', true)
  if (mongoose.connection.readyState === 1) return // already connected (serverless re-use)
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 })
  console.log('✓ MongoDB connected')
}

// For the live (serverless) server: connect once, and try again on the next request if it failed
let pending = null
export function ensureDB(uri = process.env.MONGODB_URI) {
  if (mongoose.connection.readyState === 1) return Promise.resolve()
  if (!pending) pending = connectDB(uri).catch((err) => { pending = null; throw err })
  return pending
}
