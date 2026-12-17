import { BUSINESS } from '../config.js'

// Professional WhatsApp messages the owner sends to customers from the Bookings page

const ZONE = 'Asia/Colombo'
const when = (exact, day) => (exact
  ? new Date(exact).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: ZONE })
  : new Date(day).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }))
const first = (name) => String(name || '').trim().split(/\s+/)[0] || 'there'

const LINE = '━━━━━━━━━━━━━━━━━━'

// Exact time if the customer gave one, otherwise just the booked day
function dateTime(exact, day) {
  const src = exact || day
  if (!src) return { date: '-', time: null }
  const zone = exact ? ZONE : 'UTC'
  const d = new Date(src)
  const date = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: zone })
    .replace(/^(\w+) /, '$1, ')
  const time = exact ? d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: ZONE }) : null
  return { date, time }
}

/** Sent when the owner clicks Confirm */
export function confirmMessage(b) {
  const pick = dateTime(b.pickupAt, b.startDate)
  const back = dateTime(b.returnAt, b.endDate)
  const pickupPlace = (b.pickupPlace || '').trim()
  const returnPlace = (b.returnPlace || '').trim()
  return [
    `Dear ${first(b.customerName)},`,
    `Thank you for choosing ${BUSINESS.name}. We are pleased to inform you that your vehicle booking has been successfully confirmed.`,
    ``,
    `*BOOKING CONFIRMATION*`,
    LINE,
    `*Booking Reference:* ${b.bookingNo}`,
    `*Booking Status:* Confirmed ✅`,
    ``,
    `*Vehicle Details*`,
    `• Vehicle: ${b.vehicleName || 'To be assigned'}`,
    `• Rental Service: ${b.withDriver ? 'With Driver' : 'Self-Drive'}`,
    ``,
    `*Pick-up Details*`,
    pickupPlace ? `• Location: ${pickupPlace}` : null,
    `• Date: ${pick.date}`,
    pick.time ? `• Time: ${pick.time}` : null,
    ``,
    `*Return Details*`,
    returnPlace && returnPlace !== pickupPlace ? `• Location: ${returnPlace}` : null,
    `• Date: ${back.date}`,
    back.time ? `• Time: ${back.time}` : null,
    LINE,
    ``,
    `*Important Information*`,
    b.withDriver
      ? `Our driver will meet you at the pick-up location on time. Please keep your phone reachable on the day of your trip.`
      : `Please bring your valid driving licence and National Identity Card (NIC) or passport when collecting the vehicle.`,
    ``,
    `Should you require any changes to your reservation or further assistance, please feel free to contact us.`,
    ``,
    `Thank you for choosing our services. We look forward to providing you with a comfortable and enjoyable rental experience.`,
    ``,
    `Warm regards,`,
    `*${BUSINESS.name}*`,
    `Contact: ${BUSINESS.phoneDisplay}`,
  ].filter((l) => l !== null).join('\n')
}

/** Sent when the owner clicks Mark returned */
export function returnMessage(b) {
  return [
    `Dear ${first(b.customerName)},`,
    `Thank you for choosing ${BUSINESS.name}. We are pleased to acknowledge the successful return of your rental vehicle.`,
    ``,
    `*RENTAL COMPLETION*`,
    LINE,
    `*Booking Reference:* ${b.bookingNo}`,
    `*Vehicle:* ${b.vehicleName || 'Rental vehicle'}`,
    `*Rental Service:* ${b.withDriver ? 'With Driver' : 'Self-Drive'}`,
    `*Booking Status:* Completed ✅`,
    LINE,
    ``,
    `We hope you had a safe, comfortable and enjoyable journey with us.`,
    ``,
    `Your feedback is highly valued and helps us continuously improve our services. We would appreciate hearing about your rental experience.`,
    ``,
    `Thank you for placing your trust in ${BUSINESS.name}. We look forward to welcoming you again on your next journey.`,
    ``,
    `Warm regards,`,
    `*${BUSINESS.name}*`,
    `Contact: ${BUSINESS.phoneDisplay}`,
  ].join('\n')
}

/** Used by the WhatsApp button for other bookings */
export function generalMessage(b) {
  return `Dear ${first(b.customerName)},\n\nThis is *${BUSINESS.name}* regarding your booking ${b.bookingNo}${b.vehicleName ? ` (${b.vehicleName})` : ''}.`
}

export const messageFor = (b) => (b.status === 'Completed' ? returnMessage(b) : ['Confirmed', 'In Progress'].includes(b.status) ? confirmMessage(b) : generalMessage(b))
