import mongoose from 'mongoose'

export async function connectDB(uri) {
  if (!uri) throw new Error('MONGODB_URI is missing. Add it to server/.env')
  mongoose.set('strictQuery', true)
  if (mongoose.connection.readyState === 1) return // already connected (serverless re-use)
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 })
  console.log('✓ MongoDB connected')
}
