// Adds a vehicle from a folder that holds vehicle.json + photos (JPG, PNG or WEBP).
// Photos are added in file-name order, so the first one (e.g. 01-side.jpg) is the cover.
// Used by `npm run add-vehicle` and by the automatic import that runs while the server is on.
import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { deleteImage, uploadImage } from '../config/cloudinary.js'
import Vehicle, { CATEGORIES, FUELS, GEARS, MAX_IMAGES } from '../models/Vehicle.js'

export const PHOTO_ROOT = fileURLToPath(new URL('../../vehicle-photos', import.meta.url))

/** Reads and checks a folder. Throws an Error with a plain message when something is wrong. */
export async function readVehicleFolder(dir) {
  let info
  try {
    info = JSON.parse(await readFile(path.join(dir, 'vehicle.json'), 'utf8'))
  } catch (err) {
    throw new Error(`Could not read vehicle.json (${err.message})`)
  }
  const photos = (await readdir(dir)).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort()
  if (photos.length > MAX_IMAGES) throw new Error(`A vehicle can have up to ${MAX_IMAGES} photos — this folder has ${photos.length}.`)

  const details = {
    name: String(info.name || '').trim(),
    regNo: String(info.regNo || '').trim().toUpperCase(),
    category: info.category || '',
    seats: Number(info.seats),
    gear: info.gear,
    fuel: info.fuel,
    ac: info.ac !== false,
    available: info.available !== false,
    price: String(info.price || '').trim(),
    note: String(info.note || '').trim().slice(0, 140),
  }
  if (!details.name) throw new Error('vehicle.json needs a "name".')
  if (details.category && !CATEGORIES.includes(details.category)) throw new Error(`"category" must be one of: ${CATEGORIES.join(', ')}`)
  if (!GEARS.includes(details.gear)) throw new Error(`"gear" must be one of: ${GEARS.join(', ')}`)
  if (!FUELS.includes(details.fuel)) throw new Error(`"fuel" must be one of: ${FUELS.join(', ')}`)
  if (!Number.isInteger(details.seats) || details.seats < 1 || details.seats > 60) throw new Error('"seats" must be a number from 1 to 60.')
  return { details, photos, replacesSample: info.replacesSample || '' }
}

/** True when this vehicle is already in the database (same number plate, or same name if it has no plate) */
export async function alreadyAdded(details) {
  if (details.regNo) return Boolean(await Vehicle.exists({ regNo: details.regNo }))
  return Boolean(await Vehicle.exists({ name: details.name }))
}

/** Uploads the photos and saves the vehicle. Returns a short message. */
export async function importVehicleFolder(dir, log = console.log) {
  const { details, photos, replacesSample } = await readVehicleFolder(dir)
  if (await alreadyAdded(details)) return { skipped: true, message: `"${details.name}" is already in the database — nothing changed.` }

  // A starter vehicle with the same name and no photos is replaced instead of keeping two copies
  let sample = null
  if (replacesSample) {
    const candidates = await Vehicle.find({ name: replacesSample })
    sample = candidates.find((v) => !v.images?.length && !v.image?.url) || null
  }

  const uploaded = []
  try {
    for (const file of photos) {
      uploaded.push(await uploadImage(await readFile(path.join(dir, file))))
      log(`  ✓ uploaded ${file}`)
    }
    const gallery = { images: uploaded, image: uploaded[0] || { url: '', publicId: '' } }
    if (sample) {
      sample.set({ ...details, ...gallery })
      await sample.save()
      return { message: `Updated the starter "${replacesSample}" → "${details.name}" with ${uploaded.length} photos.` }
    }
    const last = await Vehicle.findOne().sort({ order: -1 }).select('order')
    await Vehicle.create({ ...details, ...gallery, order: (last?.order ?? -1) + 1 })
    return { message: `Added "${details.name}" with ${uploaded.length} photos.` }
  } catch (err) {
    await Promise.all(uploaded.map((i) => deleteImage(i.publicId)))
    throw err
  }
}

/**
 * While the server runs, checks server/vehicle-photos every 20 seconds and adds any folder
 * whose vehicle is not in the database yet. A folder that fails is tried again only after it changes.
 */
export function startAutoImport(every = 20_000) {
  const failed = new Map() // folder → time it last changed when it failed
  let busy = false

  const scan = async () => {
    if (busy) return
    busy = true
    try {
      const entries = await readdir(PHOTO_ROOT, { withFileTypes: true }).catch(() => [])
      for (const e of entries) {
        if (!e.isDirectory()) continue
        const dir = path.join(PHOTO_ROOT, e.name)
        const changed = await folderChangedAt(dir)
        if (failed.get(dir) === changed) continue
        try {
          const { details } = await readVehicleFolder(dir)
          if (await alreadyAdded(details)) continue
          console.log(`↻ Adding vehicle from vehicle-photos/${e.name} …`)
          const res = await importVehicleFolder(dir)
          console.log(`✓ ${res.message}`)
          failed.delete(dir)
        } catch (err) {
          failed.set(dir, changed)
          console.warn(`✗ Could not add vehicle-photos/${e.name}: ${err.message}`)
        }
      }
    } finally {
      busy = false
    }
  }

  scan()
  return setInterval(scan, every).unref()
}

async function folderChangedAt(dir) {
  const files = await readdir(dir).catch(() => [])
  const times = await Promise.all(files.map((f) => stat(path.join(dir, f)).then((s) => s.mtimeMs).catch(() => 0)))
  return Math.max(0, ...times)
}
