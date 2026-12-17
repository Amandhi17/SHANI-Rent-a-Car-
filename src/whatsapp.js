import { BUSINESS } from './config.js'

/** Build a wa.me link that opens WhatsApp with a ready-made message. */
export function waLink(message = '') {
  const text = message ? `?text=${encodeURIComponent(message)}` : ''
  return `https://wa.me/${BUSINESS.whatsapp}${text}`
}

// Message sent from "Ask a question" in the vehicle details window
export function vehicleMessage(vehicle) {
  const gear = vehicle.gear === 'Auto' ? 'Automatic' : vehicle.gear
  const specs = [vehicle.seats && `${vehicle.seats} seats`, gear, vehicle.fuel].filter(Boolean).join(' · ')
  return [
    `Hello ${BUSINESS.name},`,
    `I am interested in renting one of your vehicles and would like some more information.`,
    ``,
    `*VEHICLE INQUIRY*`,
    `━━━━━━━━━━━━━━━━━━`,
    `*Vehicle:* ${vehicle.name}`,
    specs ? `*Specifications:* ${specs}` : null,
    `━━━━━━━━━━━━━━━━━━`,
    ``,
    `Kindly provide information regarding vehicle availability, daily rental rates, mileage allowance, security deposit, required documents and rental terms and conditions.`,
    ``,
    `I look forward to your response.`,
    `Thank you.`,
  ].filter((l) => l !== null).join('\n')
}

export function tourMessage(tour) {
  return [
    `Hello ${BUSINESS.name},`,
    `I am interested in planning a trip to ${tour.name} with your tour services.`,
    ``,
    `*TOUR INQUIRY*`,
    `━━━━━━━━━━━━━━━━━━`,
    `*Destination:* ${tour.name}`,
    tour.region ? `*Region:* ${tour.region}` : null,
    `━━━━━━━━━━━━━━━━━━`,
    ``,
    `Kindly provide information regarding available tour packages, transportation options, recommended attractions, tour duration and estimated charges.`,
    ``,
    `I look forward to planning my trip with you.`,
    `Thank you.`,
  ].filter((l) => l !== null).join('\n')
}

// What each service enquiry says and asks for (keys match the Services cards)
const SERVICE_INFO = {
  'Self-drive rentals': {
    name: 'Self-Drive Rentals',
    interest: 'your self-drive vehicle rental service',
    ask: 'available vehicles, rental rates, required documents and rental terms and conditions',
  },
  'Car with driver': {
    name: 'Car with Driver',
    interest: 'your vehicle rental service with a driver',
    ask: 'available vehicles, daily rates including the driver, driver accommodation and meal arrangements, and booking terms and conditions',
  },
  'Airport transfers': {
    name: 'Airport Transfers',
    interest: 'your airport transfer service',
    ask: 'available vehicles, transfer rates to and from Bandaranaike International Airport (Katunayake), waiting time and booking requirements',
  },
  'Wedding & event cars': {
    name: 'Wedding & Event Cars',
    interest: 'your wedding and event car service',
    ask: 'available vehicles, decoration options, package rates, hire duration and booking requirements',
  },
  'Long-term rentals': {
    name: 'Long-Term Rentals',
    interest: 'your long-term vehicle rental service',
    ask: 'available vehicles, weekly and monthly rental rates, mileage allowance, maintenance arrangements and rental terms and conditions',
  },
  'Tour packages': {
    name: 'Tour Packages',
    interest: 'your Sri Lanka tour packages',
    ask: 'available tour packages, vehicle and driver options, package rates, accommodation arrangements and booking requirements',
  },
}

export function serviceMessage(service) {
  const info = SERVICE_INFO[service] || {
    name: service,
    interest: `your ${service.toLowerCase()} service`,
    ask: 'available options, rates and booking requirements',
  }
  return [
    `Hello ${BUSINESS.name},`,
    `I am interested in ${info.interest}.`,
    ``,
    `*SERVICE INQUIRY*`,
    `━━━━━━━━━━━━━━━━━━`,
    `*Service:* ${info.name}`,
    `━━━━━━━━━━━━━━━━━━`,
    ``,
    `Kindly provide information regarding ${info.ask}.`,
    ``,
    `I look forward to your response.`,
    `Thank you.`,
  ].join('\n')
}

const LINE = '━━━━━━━━━━━━━━━━━━'

// "2026-12-16T16:07" → { date: 'Wednesday, 16 December 2026', time: '04:07 PM' }
function when(dt) {
  const d = new Date(dt)
  if (!dt || isNaN(d)) return { date: dt || '-', time: '-' }
  const date = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    .replace(/^(\w+) /, '$1, ')
  const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
  return { date, time }
}

// 0767773029 / 767773029 / +94 76 777 3029 → +94767773029
function intlPhone(phone = '') {
  const digits = phone.replace(/\D/g, '')
  if (/^0\d{9}$/.test(digits)) return '+94' + digits.slice(1)
  if (/^7\d{8}$/.test(digits)) return '+94' + digits
  if (/^94\d{9}$/.test(digits)) return '+' + digits
  return phone.trim()
}

export function bookingMessage(f) {
  const pick = when(f.pickupAt)
  const back = when(f.returnAt)
  const pickupPlace = (f.pickup || '').trim()
  const returnPlace = f.sameReturn ? pickupPlace : (f.dropoff || '').trim()
  const lines = [
    `Hello ${BUSINESS.name},`,
    `I would like to request a vehicle reservation with the following details.`,
    ``,
    `*VEHICLE BOOKING REQUEST*`,
    LINE,
    f.ref ? `*Booking Reference:* ${f.ref}` : null,
    f.ref ? `` : null,
    `*Customer Details*`,
    `• Full Name: ${f.name.trim()}`,
    `• Contact Number: ${intlPhone(f.phone)}`,
    ``,
    `*Vehicle Details*`,
    `• Vehicle: ${f.vehicle || 'Any available vehicle'}`,
    `• Rental Service: ${f.driver === 'driver' ? 'With Driver' : 'Self-Drive'}`,
    ``,
    `*Pick-up Details*`,
    `• Location: ${pickupPlace}`,
    `• Date: ${pick.date}`,
    `• Time: ${pick.time}`,
    ``,
    `*Return Details*`,
    returnPlace && returnPlace !== pickupPlace ? `• Location: ${returnPlace}` : null,
    `• Date: ${back.date}`,
    `• Time: ${back.time}`,
    f.notes?.trim() ? `` : null,
    f.notes?.trim() ? `*Additional Notes*` : null,
    f.notes?.trim() ? `• ${f.notes.trim()}` : null,
    LINE,
    ``,
    `Kindly confirm the vehicle availability, rental charges and booking requirements for the requested period.`,
    ``,
    `Thank you. I look forward to your response.`,
  ]
  return lines.filter((l) => l !== null).join('\n')
}
