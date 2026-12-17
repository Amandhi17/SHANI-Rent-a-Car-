// Adds one vehicle (details + photos) from a folder, the same way the admin form does.
// Usage:  npm run add-vehicle -- vehicle-photos/KX-6842
// (While the server is running, folders in vehicle-photos are also added automatically.)
import 'dotenv/config'
import path from 'node:path'
import mongoose from 'mongoose'
import { connectDB } from '../config/db.js'
import { configureCloudinary } from '../config/cloudinary.js'
import { importVehicleFolder } from '../utils/vehicleImport.js'

const folder = process.argv[2]
if (!folder) {
  console.error('✗ Tell me which folder to use, e.g.  npm run add-vehicle -- vehicle-photos/KX-6842')
  process.exit(1)
}
if (!configureCloudinary()) {
  console.error('✗ Cloudinary keys are missing in server/.env')
  process.exit(1)
}

await connectDB(process.env.MONGODB_URI)
try {
  console.log('Uploading photos to Cloudinary…')
  const res = await importVehicleFolder(path.resolve(folder))
  console.log(`${res.skipped ? '!' : '✓'} ${res.message}`)
  if (!res.skipped) console.log('Refresh the website to see it in the fleet section.')
} catch (err) {
  console.error(`✗ Could not add the vehicle: ${err.message}`)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
