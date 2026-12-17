// ─────────────────────────────────────────────────────────────
//  Starter fleet list — used only when the API (admin panel) is not connected.
//  Once the backend is running, manage vehicles at /admin instead.
//
//  • image: put real photos in /public/vehicles/ and change the path
//    (e.g. '/vehicles/axio.jpg'). The current .svg files are placeholders.
//  • price: set a text like 'Rs. 9,500' to show it, or leave null to
//    show "Rate on request".
// ─────────────────────────────────────────────────────────────
export const CATEGORIES = ['All', 'Economy', 'Sedan', 'SUV', 'Van', 'Luxury']

// Shown when a vehicle has no photo yet
export const PLACEHOLDERS = {
  Economy: '/vehicles/wagon-r.svg',
  Sedan: '/vehicles/axio.svg',
  SUV: '/vehicles/vezel.svg',
  Van: '/vehicles/kdh.svg',
  Luxury: '/vehicles/premio.svg',
}

/** True when the vehicle has a real uploaded photo (not a placeholder drawing) */
export function hasPhoto(v) {
  const url = typeof v.image === 'string' ? v.image : v.image?.url
  return !!url && !url.endsWith('.svg')
}

/** Works for both API vehicles ({ image: { url } }) and the starter list ({ image: '/path' }). */
export function vehicleImage(v) {
  const url = typeof v.image === 'string' ? v.image : v.image?.url
  return url || PLACEHOLDERS[v.category] || PLACEHOLDERS.Sedan
}

/**
 * Smaller, faster photo from Cloudinary: right width for where it is shown, best format (WebP/AVIF) and quality.
 * Other addresses (local drawings) are returned unchanged.
 */
export function photo(url, width) {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url
  if (/\/upload\/(?:[a-z]_[^/]+,?)+\//.test(url)) return url // already has settings
  return url.replace('/upload/', `/upload/f_auto,q_auto,c_limit,w_${width}/`)
}

/** Alt text for a vehicle photo: what it is and that it is for rent in Sri Lanka (helps Google Images) */
export function photoAlt(v, k = 0) {
  return k === 0 ? `${v.name} for rent in Sri Lanka – ${BUSINESS_NAME}` : `${v.name} – photo ${k + 1}`
}
const BUSINESS_NAME = 'Shani Rent A Car And Tours'

/** All photo URLs of a vehicle, cover first (empty when it has no real photos yet). */
export function vehicleImages(v) {
  const list = (Array.isArray(v.images) ? v.images : []).map((i) => (typeof i === 'string' ? i : i?.url)).filter(Boolean)
  if (!list.length && hasPhoto(v)) list.push(typeof v.image === 'string' ? v.image : v.image.url)
  return list.filter((u) => !u.endsWith('.svg'))
}

export const VEHICLES = [
  {
    id: 'wagon-r',
    name: 'Suzuki Wagon R',
    category: 'Economy',
    image: '/vehicles/wagon-r.svg',
    seats: 4, gear: 'Auto', fuel: 'Petrol', ac: true,
    price: null,
    note: 'Easy to park, great for city trips',
  },
  {
    id: 'axio',
    name: 'Toyota Axio',
    category: 'Sedan',
    image: '/vehicles/axio.svg',
    seats: 5, gear: 'Auto', fuel: 'Hybrid', ac: true,
    price: null,
    note: 'Comfortable all-rounder for families',
  },
  {
    id: 'prius',
    name: 'Toyota Prius',
    category: 'Sedan',
    image: '/vehicles/prius.svg',
    seats: 5, gear: 'Auto', fuel: 'Hybrid', ac: true,
    price: null,
    note: 'Smooth and fuel-saving on long drives',
  },
  {
    id: 'premio',
    name: 'Toyota Premio',
    category: 'Luxury',
    image: '/vehicles/premio.svg',
    seats: 5, gear: 'Auto', fuel: 'Petrol', ac: true,
    price: null,
    note: 'Spacious executive sedan',
  },
  {
    id: 'vezel',
    name: 'Honda Vezel',
    category: 'SUV',
    image: '/vehicles/vezel.svg',
    seats: 5, gear: 'Auto', fuel: 'Hybrid', ac: true,
    price: null,
    note: 'Higher seating, ideal for hill country',
  },
  {
    id: 'prado',
    name: 'Toyota Land Cruiser Prado',
    category: 'Luxury',
    image: '/vehicles/prado.svg',
    seats: 7, gear: 'Auto', fuel: 'Diesel', ac: true,
    price: null,
    note: 'Premium SUV for VIP and long tours',
  },
  {
    id: 'kdh',
    name: 'Toyota KDH Van',
    category: 'Van',
    image: '/vehicles/kdh.svg',
    seats: 12, gear: 'Manual', fuel: 'Diesel', ac: true,
    price: null,
    note: 'Group tours, airport runs and events',
  },
]

const dShort = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
/** "20 Dec – 23 Dec" */
export const periodText = (p) => `${dShort(p.from)} – ${dShort(p.to)}`
export const bookedUntilText = (v) => (v.bookedUntil ? `Booked until ${dShort(v.bookedUntil)}` : 'Currently booked')
