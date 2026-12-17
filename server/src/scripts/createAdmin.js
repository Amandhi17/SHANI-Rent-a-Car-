// Creates the admin login, or changes its password if it already exists.
// Usage:  npm run create-admin -- admin@example.com "StrongPassword123"
import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDB } from '../config/db.js'
import Admin from '../models/Admin.js'

const [email, password] = process.argv.slice(2)

if (!email || !password) {
  console.log('Usage: npm run create-admin -- <email> <password>')
  process.exit(1)
}
if (password.length < 8) {
  console.log('Please use a password with at least 8 characters.')
  process.exit(1)
}

await connectDB(process.env.MONGODB_URI)
const passwordHash = await Admin.hashPassword(password)
const existing = await Admin.findOne({ email: email.toLowerCase() })
if (existing) {
  existing.passwordHash = passwordHash
  await existing.save()
  console.log(`✓ Password updated for ${existing.email}`)
} else {
  await Admin.create({ email, passwordHash })
  console.log(`✓ Admin created: ${email.toLowerCase()}`)
}
await mongoose.disconnect()
