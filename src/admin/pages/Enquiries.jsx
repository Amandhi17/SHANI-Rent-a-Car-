import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { api } from '../../api.js'
import BookingForm from './BookingForm.jsx'
import { Confirm, Empty, PageHead, Tip, waUrl } from '../ui.jsx'

export const ENQ_STATUSES = ['New', 'Contacted', 'Booked', 'Closed']

/** Where on the website the visitor tapped the WhatsApp button */
export const SOURCES = {
  'vehicle-card': { label: 'Vehicle card', icon: 'car' },
  'vehicle-details': { label: 'Vehicle details', icon: 'eye' },
  'booking-form': { label: 'Booking form', icon: 'calendar' },
  header: { label: '“Book Now” button', icon: 'whatsapp' },
  floating: { label: 'WhatsApp button', icon: 'whatsapp' },
  contact: { label: 'Contact section', icon: 'phone' },
  hero: { label: 'Question', icon: 'help' },
  tour: { label: 'Tour', icon: 'mountain' },
  service: { label: 'Service', icon: 'layers' },
}

const ZONE = 'Asia/Colombo'
export function timeAgo(d) {
  const s = Math.max(0, (Date.now() - new Date(d)) / 1000)
  if (s < 60) return 'Just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 7 * 86400) { const n = Math.floor(s / 86400); return n === 1 ? 'Yesterday' : `${n} days ago` }
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: ZONE })
}
const fullTime = (d) => new Date(d).toLocaleString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: ZONE })
const dateTime = (d) => new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: ZONE })
const dayInput = (d) => (d ? new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(new Date(d)) : '')

/** What the enquiry is about, in plain words */
function subject(e) {
  if (e.vehicleName) return e.vehicleName
  if (e.topic) return e.topic
  if (e.source === 'hero') return 'General question'
  return 'Booking — vehicle not chosen yet'
}

export default function EnquiriesPage({ token, notify, onError, refreshBadge }) {
  const [items, setItems] = useState([])
  const [counts, setCounts] = useState({ All: 0, New: 0, Contacted: 0, Booked: 0, Closed: 0 })
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('All')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(null) // id of the enquiry whose message is shown
  const [booking, setBooking] = useState(null) // enquiry being turned into a booking
  const [deleting, setDeleting] = useState(null)
  const [busyId, setBusyId] = useState('')
  const firstLoad = useRef(true)

  const load = useCallback(() => {
    if (firstLoad.current) setLoading(true)
    Promise.all([api.enquiries(token), api.vehicles(token)])
      .then(([r, v]) => { setItems(r.items); setCounts(r.counts); setVehicles(v) })
      .catch(onError)
      .finally(() => { setLoading(false); firstLoad.current = false })
  }, [token, onError])
  useEffect(load, [load])
  // New taps keep coming in while the page is open
  useEffect(() => {
    const t = setInterval(load, 30_000)
    return () => clearInterval(t)
  }, [load])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((e) => (status === 'All' || e.status === status) &&
      (!q || [e.customerName, e.phone, e.vehicleName, e.topic, e.message, e.pickupPlace].some((x) => String(x || '').toLowerCase().includes(q))))
  }, [items, status, query])

  const apply = (saved) => {
    setItems((l) => {
      const next = l.map((x) => (x.id === saved.id ? saved : x))
      const c = Object.fromEntries(ENQ_STATUSES.map((s) => [s, next.filter((x) => x.status === s).length]))
      setCounts({ ...c, All: next.length })
      return next
    })
    refreshBadge?.()
  }

  const setEnquiryStatus = async (e, next, quiet = false) => {
    setBusyId(e.id)
    try {
      const saved = await api.updateEnquiry(e.id, { status: next }, token)
      apply(saved)
      if (!quiet) notify(`Marked as “${next}”`)
    } catch (err) { onError(err) } finally { setBusyId('') }
  }

  const startBooking = (e) => {
    const lines = ['From website enquiry']
    if (e.pickupPlace) lines.push(`Pick-up: ${e.pickupPlace}${e.pickupAt ? `, ${dateTime(e.pickupAt)}` : ''}`)
    if (e.returnPlace) lines.push(`Return: ${e.returnPlace}${e.returnAt ? `, ${dateTime(e.returnAt)}` : ''}`)
    if (e.notes) lines.push(`Customer notes: ${e.notes}`)
    if (e.topic) lines.push(`About: ${e.topic}`)
    setBooking({
      enquiry: e,
      prefill: {
        customerName: e.customerName,
        phone: e.phone,
        vehicleId: e.vehicle || '',
        vehicleName: e.vehicle ? '' : (e.vehicleName || ''),
        ...(e.pickupAt ? { startDate: dayInput(e.pickupAt) } : {}),
        ...(e.returnAt ? { endDate: dayInput(e.returnAt) } : {}),
        withDriver: e.withDriver === true,
        notes: lines.join(' · ').slice(0, 300),
      },
    })
  }

  const onBooked = async (saved) => {
    const e = booking.enquiry
    setBooking(null)
    try {
      apply(await api.updateEnquiry(e.id, { status: 'Booked', booking: saved.id }, token))
      notify(saved.status === 'Pending' ? `Booking #${saved.bookingNo} saved as Pending — click Confirm on the Bookings page when the customer agrees` : `Booking #${saved.bookingNo} saved from this enquiry`)
    } catch (err) { onError(err) }
  }

  const confirmDelete = async () => {
    const e = deleting
    setBusyId(e.id)
    try {
      await api.deleteEnquiry(e.id, token)
      setItems((l) => {
        const next = l.filter((x) => x.id !== e.id)
        const c = Object.fromEntries(ENQ_STATUSES.map((s) => [s, next.filter((x) => x.status === s).length]))
        setCounts({ ...c, All: next.length })
        return next
      })
      refreshBadge?.()
      notify('Enquiry deleted')
      setDeleting(null)
    } catch (err) { onError(err) } finally { setBusyId('') }
  }

  return (
    <div>
      <PageHead title="WhatsApp enquiries" subtitle="Everyone who tapped a WhatsApp or Book button on your website.">
        <button className="adm-btn adm-btn-ghost" onClick={load}><Icon name="refresh" size={17} /> Refresh</button>
      </PageHead>
      <Tip>
        A <strong>New</strong> enquiry means the customer opened WhatsApp with a ready-made message — check your WhatsApp for it.
        After you reply, mark it <strong>Contacted</strong>. When they confirm, click <strong>Make booking</strong>.
      </Tip>

      <div className="adm-toolbar">
        <label className="adm-search">
          <Icon name="search" size={17} />
          <input type="search" placeholder="Search name, phone, vehicle or message…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search enquiries" />
        </label>
        <div className="adm-pills" role="tablist" aria-label="Filter by status">
          {['All', ...ENQ_STATUSES].map((s) => (
            <button key={s} role="tab" aria-selected={status === s} className={status === s ? 'on' : ''} onClick={() => setStatus(s)}>
              {s} <span className={`pill-n ${s === 'New' && counts.New ? 'is-hot' : ''}`}>{counts[s] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {loading ? <div className="skel" style={{ height: 320 }} /> : shown.length === 0 ? (
        <Empty icon="whatsapp" title={items.length === 0 ? 'No enquiries yet' : 'Nothing here'}
          text={items.length === 0 ? 'When a visitor taps a WhatsApp or Book button on your website, it appears here straight away.' : 'Try another status or search word.'} />
      ) : (
        <ul className="enq-list">
          {shown.map((e) => {
            const src = SOURCES[e.source] || { label: e.source, icon: 'info' }
            const isOpen = open === e.id
            return (
              <li key={e.id} className={`enq is-${e.status.toLowerCase()} ${busyId === e.id ? 'is-busy' : ''}`}>
                <span className="enq-icon" aria-hidden="true"><Icon name={src.icon} size={20} /></span>

                <div className="enq-main">
                  <div className="enq-top">
                    <strong className="enq-who">{e.customerName || 'Website visitor'}</strong>
                    {e.status === 'New' && <span className="enq-new">New</span>}
                    <span className="enq-src">{src.label}</span>
                    <time className="enq-time" dateTime={e.createdAt} title={fullTime(e.createdAt)}>{timeAgo(e.createdAt)}</time>
                  </div>
                  <p className="enq-subject">{subject(e)}</p>
                  <div className="enq-chips">
                    {e.phone && <span><Icon name="phone" size={14} /> {e.phone}</span>}
                    {e.pickupAt && <span><Icon name="calendar" size={14} /> {dateTime(e.pickupAt)}{e.returnAt ? ` → ${dateTime(e.returnAt)}` : ''}</span>}
                    {e.pickupPlace && <span><Icon name="pin" size={14} /> {e.pickupPlace}</span>}
                    {e.withDriver !== null && e.withDriver !== undefined && <span><Icon name={e.withDriver ? 'wheel' : 'key'} size={14} /> {e.withDriver ? 'With driver' : 'Self drive'}</span>}
                    {e.status === 'Booked' && <span className="ok"><Icon name="checkCircle" size={14} /> Booking made</span>}
                  </div>
                  {e.message && (
                    <>
                      <button type="button" className="enq-toggle" onClick={() => setOpen(isOpen ? null : e.id)} aria-expanded={isOpen}>
                        {isOpen ? 'Hide message' : 'Show WhatsApp message'} <Icon name="chevron" size={14} />
                      </button>
                      {isOpen && <pre className="enq-msg">{e.message}</pre>}
                    </>
                  )}
                </div>

                <div className="enq-side">
                  <label className="enq-status">
                    <span className="sr-only">Status</span>
                    <select value={e.status} onChange={(ev) => setEnquiryStatus(e, ev.target.value)} disabled={busyId === e.id}>
                      {ENQ_STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                    <Icon name="chevron" size={14} />
                  </label>
                  <div className="enq-actions">
                    {e.status !== 'Booked' && (
                      <button className="adm-btn adm-btn-primary" onClick={() => startBooking(e)} disabled={busyId === e.id}><Icon name="plus" size={16} /> Make booking</button>
                    )}
                    {e.status === 'New' && (
                      <button className="adm-btn adm-btn-ghost" onClick={() => setEnquiryStatus(e, 'Contacted')} disabled={busyId === e.id}><Icon name="check" size={16} /> Contacted</button>
                    )}
                    {e.phone && <a className="adm-icon wa" href={waUrl(e.phone, `Hello ${e.customerName || ''}, this is Shani Rent A Car And Tours about your booking request.`)} target="_blank" rel="noreferrer" title="Reply on WhatsApp" aria-label="Reply on WhatsApp"><Icon name="whatsapp" size={18} /></a>}
                    <button className="adm-icon danger" onClick={() => setDeleting(e)} title="Delete" aria-label="Delete enquiry"><Icon name="trash" size={18} /></button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {booking && (
        <BookingForm booking={null} prefill={booking.prefill} vehicles={vehicles} token={token}
          onClose={() => setBooking(null)} onSaved={onBooked} onError={onError} />
      )}
      {deleting && (
        <Confirm title="Delete this enquiry?" text="It is removed from this list only. Your WhatsApp chat and any booking stay as they are."
          confirmLabel="Delete" busy={busyId === deleting.id} onConfirm={confirmDelete} onCancel={() => setDeleting(null)} />
      )}
    </div>
  )
}
