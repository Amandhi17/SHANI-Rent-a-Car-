// Adds the starter vehicle list to the database (only if it is empty).
// Usage:  npm run seed
import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDB } from '../config/db.js'
import Vehicle from '../models/Vehicle.js'

const STARTER = [
  { name: 'Suzuki Wagon R', category: 'Economy', seats: 4, gear: 'Auto', fuel: 'Petrol', note: 'Easy to park, great for city trips' },
  { name: 'Toyota Axio', category: 'Sedan', seats: 5, gear: 'Auto', fuel: 'Hybrid', note: 'Comfortable all-rounder for families' },
  { name: 'Toyota Prius', category: 'Sedan', seats: 5, gear: 'Auto', fuel: 'Hybrid', note: 'Smooth and fuel-saving on long drives' },
  { name: 'Toyota Premio', category: 'Luxury', seats: 5, gear: 'Auto', fuel: 'Petrol', note: 'Spacious executive sedan' },
  { name: 'Honda Vezel', category: 'SUV', seats: 5, gear: 'Auto', fuel: 'Hybrid', note: 'Higher seating, ideal for hill country' },
  { name: 'Toyota Land Cruiser Prado', category: 'Luxury', seats: 7, gear: 'Auto', fuel: 'Diesel', note: 'Premium SUV for VIP and long tours' },
  { name: 'Toyota KDH Van', category: 'Van', seats: 12, gear: 'Manual', fuel: 'Diesel', note: 'Group tours, airport runs and events' },
]

await connectDB(process.env.MONGODB_URI)
const count = await Vehicle.countDocuments()
if (count > 0) {
  console.log(`Database already has ${count} vehicles — nothing added.`)
} else {
  await Vehicle.insertMany(STARTER.map((v, i) => ({ ...v, order: i })))
  console.log(`✓ Added ${STARTER.length} starter vehicles. Add photos and prices from the admin panel.`)
}
await mongoose.disconnect()
