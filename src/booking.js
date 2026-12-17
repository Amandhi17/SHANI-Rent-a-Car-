import { API_URL } from './api.js'

/** Any button on the site can open the booking pop-up: openBooking('Toyota Axio') or openBooking() */
export const OPEN_BOOKING = 'shani:open-booking'
export const openBooking = (vehicle = '') => window.dispatchEvent(new CustomEvent(OPEN_BOOKING, { detail: { vehicle } }))

export class RequestError extends Error {
  constructor(message, status) { super(message); this.status = status }
}

/**
 * Saves the customer's request as a Pending booking in the admin panel.
 * Sent as text/plain so the browser needs no extra permission round trip.
 * Resolves to { bookingNo }.
 */
export async function sendBookingRequest(data) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 7000)
  try {
    const res = await fetch(`${API_URL}/api/booking-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify(data),
      signal: ctrl.signal,
      keepalive: true,
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) throw new RequestError(body.message || 'Could not save your request.', res.status)
    return body
  } catch (err) {
    if (err instanceof RequestError) throw err
    throw new RequestError('We could not reach our booking system, but your WhatsApp message still has all the details.', 0)
  } finally {
    clearTimeout(timer)
  }
}

/** ISO time from a <input type="datetime-local"> value, read in the visitor's own time zone */
export const isoFromLocal = (v) => {
  if (!v) return null
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}
