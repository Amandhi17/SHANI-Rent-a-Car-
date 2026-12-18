import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { api } from '../../api.js'
import BookingForm from './BookingForm.jsx'
import { confirmMessage, messageFor, returnMessage } from '../messages.js'
import { ACTIVE, Confirm, Empty, PageHead, PdfButton, STATUSES, StatusBadge, daysText, fmtDay, money, toInput, todayInput, waUrl } from '../ui.jsx'

export default function BookingsPage({ token, notify, onError, intent, clearIntent, refreshBadge }) {
  const [bookings, setBookings] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState(intent === 'pending' ? 'Pending' : 'All')
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(intent === 'add' ? {} : null)
  const firstLoad = useRef(true)
  const [deleting, setDeleting] = useState(null)
  const [busyId, setBusyId] = useState('')

  useEffect(() => { if (intent) clearIntent() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(() => {
    if (firstLoad.current) setLoading(true)
    Promise.all([api.bookings(token), api.vehicles(token)])
      .then(([b, v]) => { setBookings(b); setVehicles(v) })
      .catch(onError)
      .finally(() => { setLoading(false); firstLoad.current = false })
  }, [token, onError])
  useEffect(load, [load])
  // New requests from the website appear without reloading
  useEffect(() => {
    const t = setInterval(load, 30_000)
    return () => clearInterval(t)
  }, [load])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return bookings.filter((b) => (status === 'All' || b.status === status || (status === 'On rent' && ACTIVE.includes(b.status) && toInput(b.startDate) <= todayInput())) &&
      (!q || [b.customerName, b.phone, b.vehicleName, b.bookingNo].some((x) => String(x || '').toLowerCase().includes(q))))
  }, [bookings, status, query])

  // Show the list 15 at a time so the page stays short and quick to scan
  const PER_PAGE = 15
  const [page, setPage] = useState(1)
  useEffect(() => { setPage(1) }, [status, query])
  const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE))
  const pageRows = shown.slice((Math.min(page, pages) - 1) * PER_PAGE, Math.min(page, pages) * PER_PAGE)

  const counts = useMemo(() => Object.fromEntries(STATUSES.map((s) => [s, bookings.filter((b) => b.status === s).length])), [bookings])

  const today = todayInput()
  const started = (b) => toInput(b.startDate) <= today
  const overdue = (b) => ACTIVE.includes(b.status) && toInput(b.endDate) < today
  const summary = useMemo(() => ({
    pending: bookings.filter((b) => b.status === 'Pending').length,
    upcoming: bookings.filter((b) => ACTIVE.includes(b.status) && toInput(b.startDate) > today).length,
    onRent: bookings.filter((b) => ACTIVE.includes(b.status) && toInput(b.startDate) <= today).length,
  }), [bookings, today])

  const MSG = {
    confirm: (b) => `#${b.bookingNo} confirmed — ${b.vehicleName || 'the vehicle'} is now blocked on the website for those days`,
    return: (b, list) => (list.some((x) => x.id !== b.id && x.vehicle && x.vehicle === b.vehicle && ACTIVE.includes(x.status) && toInput(x.startDate) <= todayInput())
      ? `#${b.bookingNo} marked returned — ${b.vehicleName} still has another booking running`
      : `${b.vehicleName || 'Vehicle'} returned — it shows as available on the website again`),
    cancel: (b) => `#${b.bookingNo} cancelled`,
  }
  const MESSAGE = { confirm: confirmMessage, return: returnMessage }
  const act = async (b, action) => {
    // Confirm and Mark returned also open WhatsApp with a message for the customer.
    // The tab is opened straight away (browsers block it after waiting) and filled in once saved.
    const sendWa = MESSAGE[action] && waUrl(b.phone)
    const tab = sendWa ? window.open('', '_blank') : null
    if (tab) tab.document.write('<p style="font:16px system-ui;padding:24px;color:#155C30">Opening WhatsApp…</p>')
    setBusyId(b.id)
    try {
      const saved = await api.bookingAction(b.id, action, token)
      setBookings((l) => l.map((x) => (x.id === b.id ? saved : x)))
      refreshBadge?.()
      const link = sendWa ? waUrl(saved.phone, MESSAGE[action](saved)) : ''
      if (tab) tab.location.href = link
      notify(MSG[action](b, bookings) + (tab ? ' · WhatsApp message ready — press Send'
        : link ? ' · Your browser blocked WhatsApp — click the green WhatsApp button on this booking'
          : ' · No phone number, so no WhatsApp message'))
    } catch (err) {
      tab?.close()
      onError(err)
    } finally { setBusyId('') }
  }

  const onSaved = (saved, isNew) => {
    setBookings((l) => (isNew ? [saved, ...l] : l.map((x) => (x.id === saved.id ? saved : x))))
    setEditing(null)
    refreshBadge?.()
    notify(isNew ? `Booking #${saved.bookingNo} saved` : `Booking #${saved.bookingNo} updated`)
  }

  const confirmDelete = async () => {
    const b = deleting
    setBusyId(b.id)
    try {
      await api.deleteBooking(b.id, token)
      setBookings((l) => l.filter((x) => x.id !== b.id))
      notify(`Booking #${b.bookingNo} deleted`)
      setDeleting(null)
    } catch (err) { onError(err) } finally { setBusyId('') }
  }

  return (
    <div>
      <PageHead kicker="Reservations" title="Bookings" subtitle="Keep track of every rental in one place.">
        <PdfButton disabled={loading} make={(pdf) => pdf.bookingsPdf({ rows: shown, status, query })} />
        <button className="adm-btn adm-btn-primary" onClick={() => setEditing({})}><Icon name="plus" size={18} /> Add booking</button>
      </PageHead>

      <div className="bk-summary">
        <button className={`bk-card ${status === 'Pending' ? 'on' : ''}`} onClick={() => setStatus('Pending')}>
          <span className="bk-card-icon is-wait"><Icon name="clock" size={22} /></span>
          <span><strong>{summary.pending}</strong><small>Waiting for confirmation</small></span>
        </button>
        <button className={`bk-card ${status === 'Confirmed' ? 'on' : ''}`} onClick={() => setStatus('Confirmed')}>
          <span className="bk-card-icon is-ok"><Icon name="checkCircle" size={22} /></span>
          <span><strong>{summary.upcoming}</strong><small>Upcoming confirmed</small></span>
        </button>
        <button className={`bk-card ${status === 'On rent' ? 'on' : ''}`} onClick={() => setStatus('On rent')}>
          <span className="bk-card-icon is-rent"><Icon name="car" size={22} /></span>
          <span><strong>{summary.onRent}</strong><small>Cars on rent now</small></span>
        </button>
      </div>

      <div className="adm-toolbar">
        <label className="adm-search">
          <Icon name="search" size={17} />
          <input type="search" placeholder="Search name, phone, vehicle or ID…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search bookings" />
        </label>
        <div className="adm-pills" role="tablist" aria-label="Filter by status">
          {['All', ...STATUSES].map((s) => (
            <button key={s} role="tab" aria-selected={status === s} className={status === s ? 'on' : ''} onClick={() => setStatus(s)}>
              {s} <span className={`pill-n ${s === 'Pending' && counts.Pending ? 'is-hot' : ''}`}>{s === 'All' ? bookings.length : counts[s]}</span>
            </button>
          ))}
        </div>
      </div>

      {loading ? <div className="skel" style={{ height: 320 }} /> : shown.length === 0 ? (
        <Empty icon="calendar" title={bookings.length === 0 ? 'No bookings yet' : 'No bookings match'}
          text={bookings.length === 0 ? 'Add your first booking after a customer confirms on WhatsApp.' : 'Try another status or search word.'}
          action={bookings.length === 0 && <button className="adm-btn adm-btn-primary" onClick={() => setEditing({})}><Icon name="plus" size={18} /> Add booking</button>} />
      ) : (
        <div className="card no-pad">
          <div className="tbl-wrap">
            <table className="tbl tbl-big tbl-bk">
              <thead>
                <tr><th>Booking</th><th>Customer</th><th>Vehicle</th><th>Dates</th><th className="num">Amount</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr>
              </thead>
              <tbody>
                {pageRows.map((b) => (
                  <tr key={b.id} className={busyId === b.id ? 'is-busy' : ''}>
                    <td className="mono bk-id" data-l="Booking">#{b.bookingNo}
                      {b.source === 'website' && <span className="bk-src">From website</span>}
                    </td>
                    <td data-l="Customer"><strong>{b.customerName}</strong>{b.phone && <span className="sub">{b.phone}</span>}</td>
                    <td data-l="Vehicle">{b.vehicleName || '—'}{b.withDriver && <span className="sub">With driver</span>}</td>
                    <td data-l="Dates" className="nowrap">{fmtDay(b.startDate)} – {fmtDay(b.endDate)}
                      <span className="sub">{daysText(b.startDate, b.endDate)}{b.pickupAt ? ` · ${new Date(b.pickupAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Colombo' })} pick-up` : ''}</span>
                      {b.pickupPlace && <span className="sub"><Icon name="pin" size={12} /> {b.pickupPlace}</span>}
                      {overdue(b) && <span className="bk-flag is-late">Overdue — not returned</span>}
                      {!overdue(b) && ACTIVE.includes(b.status) && started(b) && <span className="bk-flag is-rent">On rent now</span>}
                      {b.status === 'Completed' && b.returnedAt && <span className="sub">Returned {fmtDay(b.returnedAt)}</span>}
                    </td>
                    <td data-l="Amount" className="num nowrap">{b.amount ? money(b.amount) : '—'}</td>
                    <td data-l="Status"><StatusBadge status={b.status} /></td>
                    <td className="act-cell"><div className="row-actions">
                      {b.status === 'Pending' && (
                        <button className="bk-btn is-confirm" onClick={() => act(b, 'confirm')} disabled={busyId === b.id}><Icon name="check" size={16} /> Confirm</button>
                      )}
                      {ACTIVE.includes(b.status) && started(b) && (
                        <button className="bk-btn is-return" onClick={() => act(b, 'return')} disabled={busyId === b.id}><Icon name="car" size={16} /> Mark returned</button>
                      )}
                      {(b.status === 'Pending' || (b.status === 'Confirmed' && !started(b))) && (
                        <button className="adm-icon" onClick={() => act(b, 'cancel')} disabled={busyId === b.id} title="Cancel booking" aria-label={`Cancel #${b.bookingNo}`}><Icon name="close" size={18} /></button>
                      )}
                      {b.phone && <a className="adm-icon wa" href={waUrl(b.phone, messageFor(b))} target="_blank" rel="noreferrer" title={b.status === 'Completed' ? 'Send thank-you message' : ['Confirmed', 'In Progress'].includes(b.status) ? 'Send confirmation again' : 'Message on WhatsApp'} aria-label={`WhatsApp ${b.customerName}`}><Icon name="whatsapp" size={18} /></a>}
                      <button className="adm-icon" onClick={() => setEditing(b)} title="Edit" aria-label={`Edit #${b.bookingNo}`}><Icon name="edit" size={18} /></button>
                      <button className="adm-icon danger" onClick={() => setDeleting(b)} title="Delete" aria-label={`Delete #${b.bookingNo}`}><Icon name="trash" size={18} /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <div className="pager">
              <span className="pager-info">
                Showing {(Math.min(page, pages) - 1) * PER_PAGE + 1}–{Math.min(Math.min(page, pages) * PER_PAGE, shown.length)} of {shown.length} bookings
              </span>
              <div className="pager-btns">
                <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} aria-label="Previous page"><Icon name="left" size={16} /></button>
                {Array.from({ length: pages }, (_, i) => i + 1)
                  .filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1)
                  .map((n, i, arr) => (
                    <span key={n} className="pager-group">
                      {i > 0 && n - arr[i - 1] > 1 && <span className="pager-gap">…</span>}
                      <button type="button" className={n === page ? 'on' : ''} onClick={() => setPage(n)} aria-current={n === page ? 'page' : undefined}>{n}</button>
                    </span>
                  ))}
                <button type="button" onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page >= pages} aria-label="Next page"><Icon name="right" size={16} /></button>
              </div>
            </div>
          )}
        </div>
      )}

      {editing && <BookingForm booking={editing.id ? editing : null} vehicles={vehicles} token={token} onClose={() => setEditing(null)} onSaved={onSaved} onError={onError} />}
      {deleting && (
        <Confirm title={`Delete booking #${deleting.bookingNo}?`} text={`This removes ${deleting.customerName}’s booking from your records. If the trip was cancelled, you can set the status to “Cancelled” instead.`}
          confirmLabel="Delete booking" busy={busyId === deleting.id} onConfirm={confirmDelete} onCancel={() => setDeleting(null)} />
      )}
    </div>
  )
}
