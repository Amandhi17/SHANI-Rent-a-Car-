import { API_URL } from './api.js'

/**
 * Tells the admin panel that a visitor tapped a WhatsApp button.
 * Uses sendBeacon so it still arrives when the phone switches to WhatsApp straight away.
 * Never blocks or breaks the WhatsApp link.
 */
export function trackEnquiry(data) {
  try {
    // The same tap twice within a minute is counted once
    const key = JSON.stringify([data.source, data.vehicleId || '', data.topic || '', data.message || ''])
    const last = JSON.parse(sessionStorage.getItem('enq-last') || 'null')
    if (last && last.key === key && Date.now() - last.t < 60_000) return
    sessionStorage.setItem('enq-last', JSON.stringify({ key, t: Date.now() }))
  } catch { /* private mode: just send */ }

  const url = `${API_URL}/api/enquiries`
  const body = JSON.stringify(data)
  try {
    if (navigator.sendBeacon?.(url, new Blob([body], { type: 'text/plain' }))) return
  } catch { /* fall back to fetch */ }
  fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'text/plain' }, keepalive: true }).catch(() => {})
}

/** ISO time from a <input type="datetime-local"> value, read in the visitor's own time zone */
export const isoFromLocal = (v) => {
  if (!v) return null
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}
