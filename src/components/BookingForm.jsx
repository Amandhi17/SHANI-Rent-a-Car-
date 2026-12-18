import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { bookingMessage, waLink } from '../whatsapp.js'
import { isoFromLocal, sendBookingRequest } from '../booking.js'
import { periodText, photo, vehicleImage } from '../data/vehicles.js'
import { checkPhone } from '../phone.js'

const EMPTY = {
  name: '', phone: '', pickup: '', dropoff: '', sameReturn: true,
  pickupAt: '', returnAt: '', vehicle: '', driver: 'self', notes: '',
}

/** First confirmed period of this vehicle that overlaps the chosen days (whole days, Sri Lanka calendar) */
function clashWith(vehicle, fromLocal, toLocal) {
  if (!vehicle?.bookedDates?.length || !fromLocal || !toLocal) return null
  const from = Date.parse(`${fromLocal.slice(0, 10)}T00:00:00Z`)
  const to = Date.parse(`${toLocal.slice(0, 10)}T00:00:00Z`)
  return vehicle.bookedDates.find((p) => Date.parse(p.from) <= to && from <= Date.parse(p.to)) || null
}

const nowLocal = () => {
  const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
  return d.toISOString().slice(0, 16)
}

/**
 * The booking form. Sending it:
 *  1. saves the request as a Pending booking in the admin panel, and
 *  2. opens WhatsApp with the full booking message (and its reference number).
 */
function BookingPanel({ vehicles, chosenVehicle = '', idPrefix = 'b', compact = false, lockVehicle = false, onSent }) {
  const [f, setF] = useState({ ...EMPTY, vehicle: chosenVehicle })
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(null) // { ref, link, note }

  useEffect(() => {
    if (chosenVehicle) setF((s) => ({ ...s, vehicle: chosenVehicle }))
  }, [chosenVehicle])

  // Phone: checked when the customer leaves the box, and again on send
  const [phoneError, setPhoneError] = useState('')
  const set = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setF((s) => ({ ...s, [k]: v }))
    setError('')
    if (k === 'phone') setPhoneError('')
  }
  const phoneProblem = (value) => {
    const r = checkPhone(value)
    if (!r.ok) return r.error
    if (!r.mobile) return 'Please use a mobile number that has WhatsApp (070–078), so we can confirm your booking.'
    return ''
  }
  const checkPhoneBox = () => { if (f.phone.trim()) setPhoneError(phoneProblem(f.phone)) }
  const id = (k) => `${idPrefix}-${k}`

  const submit = async (e) => {
    e.preventDefault()
    if (sending) return
    if (!f.name.trim() || !f.phone.trim() || !f.pickup.trim() || !f.pickupAt || !f.returnAt) {
      setError('Please fill in your name, phone number, pick-up location and both dates.')
      return
    }
    const phoneMsg = phoneProblem(f.phone)
    if (phoneMsg) {
      setPhoneError(phoneMsg)
      setError(phoneMsg)
      document.getElementById(id('phone'))?.focus()
      return
    }
    const phone = checkPhone(f.phone)
    if (!f.sameReturn && !f.dropoff.trim()) {
      setError('Please add the return location, or tick “Return to the same location”.')
      return
    }
    if (new Date(f.returnAt) <= new Date(f.pickupAt)) {
      setError('The return time must be after the pick-up time.')
      return
    }
    const chosen = vehicles.find((v) => v.name === f.vehicle)
    const clash = clashWith(chosen, f.pickupAt, f.returnAt)
    if (clash) {
      setError(`${chosen.name} is already booked ${periodText(clash)}. Please choose other dates or another vehicle.`)
      return
    }

    // On computers WhatsApp opens in a new tab; open it now (while the click still counts) and fill it in after saving
    const phoneLike = window.matchMedia?.('(pointer: coarse)').matches
    const tab = phoneLike ? null : window.open('', '_blank')
    if (tab) tab.document.write('<p style="font:16px system-ui;padding:24px;color:#1D4531">Opening WhatsApp…</p>')

    setSending(true)
    setError('')
    let ref = ''
    let note = ''
    try {
      const res = await sendBookingRequest({
        name: f.name, phone: phone.e164,
        vehicleId: chosen?.id, vehicleName: f.vehicle,
        pickupPlace: f.pickup, returnPlace: f.sameReturn ? f.pickup : f.dropoff,
        pickupAt: isoFromLocal(f.pickupAt), returnAt: isoFromLocal(f.returnAt),
        withDriver: f.driver === 'driver', notes: f.notes,
      })
      ref = res.bookingNo || ''
    } catch (err) {
      if (err.status === 400 || err.status === 429) {
        tab?.close()
        setSending(false)
        setError(err.message)
        return
      }
      note = err.message
    }
    const link = waLink(bookingMessage({ ...f, ref }))
    setSending(false)
    setDone({ ref, link, note })
    onSent?.()
    if (tab) tab.location.href = link
    else if (phoneLike) window.location.href = link
  }

  if (done) {
    return (
      <div className="booking-done" role="status">
        <span className="booking-done-icon"><Icon name="check" size={30} /></span>
        <h3>Booking request sent{done.ref ? <> · <span>{done.ref}</span></> : ''}</h3>
        <p>
          Thank you, {f.name.split(' ')[0]}! Please press <strong>Send</strong> in WhatsApp so we receive your message.
          We’ll check availability and confirm your booking on WhatsApp shortly.
        </p>
        {done.note && <p className="booking-done-note">{done.note}</p>}
        <div className="booking-done-actions">
          <a className="btn btn-wa btn-lg" href={done.link} target="_blank" rel="noreferrer"><Icon name="whatsapp" size={20} /> Open WhatsApp again</a>
          <button type="button" className="btn btn-outline btn-lg" onClick={() => { setDone(null); setF({ ...EMPTY, vehicle: chosenVehicle }) }}>New booking</button>
        </div>
      </div>
    )
  }

  return (
    <form className={`booking ${compact ? 'is-compact' : ''}`} onSubmit={submit} noValidate>
      {!compact && (
        <div className="booking-head">
          <div>
            <h2 id="book-title">Book your ride</h2>
            <p>Fill this in and it opens WhatsApp with your booking ready to send.</p>
          </div>
          <DriverSwitch f={f} set={set} name={id('driver')} />
        </div>
      )}
      {compact && <DriverSwitch f={f} set={set} name={id('driver')} />}

      <div className="booking-grid">
        {compact && <p className="bm-step"><span>1</span> Your details</p>}
        <div className="field">
          <label htmlFor={id('name')}>Your name</label>
          <input id={id('name')} value={f.name} onChange={set('name')} placeholder="e.g. Nimal Perera" autoComplete="name" maxLength={80} />
        </div>
        <div className={`field${phoneError ? ' has-error' : ''}`}>
          <label htmlFor={id('phone')}>WhatsApp number</label>
          <input id={id('phone')} type="tel" value={f.phone} onChange={set('phone')} onBlur={checkPhoneBox} placeholder="07X XXX XXXX" inputMode="tel" autoComplete="tel" maxLength={20}
            aria-invalid={Boolean(phoneError)} aria-describedby={id('phone-help')} />
          <small id={id('phone-help')} className={phoneError ? 'field-error' : 'field-help'} role={phoneError ? 'alert' : undefined}>
            {phoneError || 'Sri Lankan mobile, or + and country code if you are overseas'}
          </small>
        </div>
        {compact && <p className="bm-step"><span>2</span> Trip details</p>}
        <div className="field">
          <label htmlFor={id('vehicle')}>Vehicle</label>
          {lockVehicle && chosenVehicle ? (
            // Opened from a vehicle's own Book button: the vehicle is fixed for this booking
            <div className="locked-field" title="This booking is for the vehicle you selected">
              <Icon name="car" size={15} />
              <input id={id('vehicle')} value={chosenVehicle} readOnly aria-readonly="true" tabIndex={-1} />
              <Icon name="lock" size={14} />
            </div>
          ) : (
            <select id={id('vehicle')} value={f.vehicle} onChange={set('vehicle')}>
              <option value="">Any available</option>
              {vehicles.map((v) => <option key={v.id} value={v.name}>{v.name}{v.available === false ? ' (currently booked)' : v.bookedDates?.length ? ' (some dates booked)' : ''}</option>)}
            </select>
          )}
        </div>
        <div className="field">
          <label htmlFor={id('pickup')}><Icon name="pin" size={15} /> Pick-up location</label>
          <input id={id('pickup')} value={f.pickup} onChange={set('pickup')} placeholder="Airport, hotel or city" maxLength={120} />
        </div>
        <div className="field">
          <label htmlFor={id('from')}><Icon name="calendar" size={15} /> Pick-up date &amp; time</label>
          <input id={id('from')} type="datetime-local" min={nowLocal()} value={f.pickupAt} onChange={set('pickupAt')} />
        </div>
        <div className="field">
          <label htmlFor={id('to')}><Icon name="calendar" size={15} /> Return date &amp; time</label>
          <input id={id('to')} type="datetime-local" min={f.pickupAt || nowLocal()} value={f.returnAt} onChange={set('returnAt')} />
        </div>
        <div className="field field-check">
          <label className="check">
            <input type="checkbox" checked={f.sameReturn} onChange={set('sameReturn')} />
            Return to the same location
          </label>
          {!f.sameReturn && (
            <input aria-label="Return location" value={f.dropoff} onChange={set('dropoff')} placeholder="Return location" maxLength={120} />
          )}
        </div>
        <div className="field field-wide">
          <label htmlFor={id('notes')}>Notes <span>(optional)</span></label>
          <input id={id('notes')} value={f.notes} onChange={set('notes')} placeholder="Child seat, flight number, places you want to visit…" maxLength={300} />
        </div>
        <button type="submit" className="btn btn-wa btn-lg booking-submit" disabled={sending}>
          <Icon name="whatsapp" size={compact ? 18 : 22} /> {sending ? 'Sending…' : 'Send on WhatsApp'}
        </button>
        {compact && <p className="bm-trust"><Icon name="shield" size={14} /> No payment now — we’ll confirm availability and the rate on WhatsApp.</p>}
      </div>

      {error && <p className="booking-error" role="alert">{error}</p>}
    </form>
  )
}

function DriverSwitch({ f, set, name }) {
  return (
    <div className="seg" role="radiogroup" aria-label="Service type">
      <label className={f.driver === 'self' ? 'on' : ''}>
        <input type="radio" name={name} value="self" checked={f.driver === 'self'} onChange={set('driver')} />
        <Icon name="key" size={18} /> Self drive
      </label>
      <label className={f.driver === 'driver' ? 'on' : ''}>
        <input type="radio" name={name} value="driver" checked={f.driver === 'driver'} onChange={set('driver')} />
        <Icon name="wheel" size={18} /> With driver
      </label>
    </div>
  )
}

/** The booking section on the page */
export default function BookingForm({ chosenVehicle, vehicles = [] }) {
  return (
    <section className="booking-sec" id="book" aria-labelledby="book-title">
      <div className="wrap">
        <BookingPanel vehicles={vehicles} chosenVehicle={chosenVehicle} />
      </div>
    </section>
  )
}

/** The same form as a pop-up — opened by every "Book" button on the site */
export function BookingModal({ vehicles = [], vehicle = '', onClose }) {
  const v = vehicles.find((x) => x.name === vehicle)
  const box = useRef(null)

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    box.current?.focus()
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [onClose])

  return (
    <div className="bm-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bm" role="dialog" aria-modal="true" aria-labelledby="bm-title" tabIndex={-1} ref={box}>
        <button type="button" className="vd-close" onClick={onClose} aria-label="Close"><Icon name="close" size={17} /></button>
        <div className="bm-head">
          {v
            ? <img src={photo(vehicleImage(v), 240)} alt="" className="bm-thumb" />
            : <span className="bm-thumb bm-thumb-icon"><Icon name="calendar" size={24} /></span>}
          <div className="bm-title">
            <p className="bm-kicker">{v ? 'Book this vehicle' : 'Booking request'}</p>
            <h2 id="bm-title">{v ? v.name : 'Book your ride'}</h2>
            {v ? (
              <ul className="bm-chips">
                <li><Icon name="users" size={13} /> {v.seats} seats</li>
                <li><Icon name="gear" size={13} /> {v.gear === 'Auto' ? 'Automatic' : v.gear}</li>
                <li><Icon name="fuel" size={13} /> {v.fuel}</li>
                {v.price && <li className="is-price">{v.price}<span>/day</span></li>}
              </ul>
            ) : <p className="bm-sub">Tell us your dates — we’ll confirm on WhatsApp.</p>}
          </div>
        </div>
        <BookingPanel vehicles={vehicles} chosenVehicle={vehicle} idPrefix="m" compact lockVehicle={Boolean(vehicle)} />
      </div>
    </div>
  )
}
