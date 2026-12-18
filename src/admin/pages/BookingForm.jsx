import { useMemo, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { api } from '../../api.js'
import { Modal, STATUSES, daysBetween, toInput, todayInput } from '../ui.jsx'
import { checkPhone } from '../../phone.js'

const rateOf = (price) => Number(String(price || '').replace(/[^\d]/g, '')) || 0

export default function BookingForm({ booking, prefill, vehicles, token, onClose, onSaved, onError }) {
  const isNew = !booking
  const [f, setF] = useState(() => ({
    customerName: booking?.customerName || '',
    phone: booking?.phone || '',
    vehicleId: booking?.vehicle || '',
    vehicleName: booking?.vehicle ? '' : booking?.vehicleName || '',
    startDate: toInput(booking?.startDate) || todayInput(),
    endDate: toInput(booking?.endDate) || '',
    withDriver: booking?.withDriver ?? false,
    amount: booking ? String(booking.amount ?? '') : '',
    status: booking?.status || 'Pending',
    notes: booking?.notes || '',
    ...(isNew && prefill ? prefill : {}),
  }))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [phoneError, setPhoneError] = useState('')
  const set = (k) => (e) => {
    setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
    if (k === 'phone') setPhoneError('')
  }
  const checkPhoneBox = () => {
    if (!f.phone.trim()) return setPhoneError('')
    const r = checkPhone(f.phone)
    setPhoneError(r.ok ? '' : r.error)
  }

  const vehicle = vehicles.find((v) => v.id === f.vehicleId)
  const days = f.startDate && f.endDate && f.endDate >= f.startDate ? daysBetween(f.startDate, f.endDate) : 0
  const suggestion = useMemo(() => {
    const rate = rateOf(vehicle?.price)
    return rate && days ? { rate, total: rate * days } : null
  }, [vehicle, days])

  const submit = async (e) => {
    e.preventDefault()
    if (!f.customerName.trim()) return setError('Please type the customer’s name.')
    // Phone is optional here, but if it is filled in it must be a real number (landlines are fine)
    let phone = ''
    if (f.phone.trim()) {
      const r = checkPhone(f.phone)
      if (!r.ok) { setPhoneError(r.error); return setError(r.error) }
      phone = r.e164
    }
    if (!f.startDate || !f.endDate) return setError('Please choose the pick-up and return dates.')
    if (f.endDate < f.startDate) return setError('The return date cannot be before the pick-up date.')
    setBusy(true)
    setError('')
    try {
      // The amount is worked out from the vehicle's daily rate × days, the same way as website bookings
      const data = { ...f, phone, amount: suggestion ? String(suggestion.total) : f.amount }
      const saved = isNew ? await api.createBooking(data, token) : await api.updateBooking(booking.id, data, token)
      onSaved(saved, isNew)
    } catch (err) {
      if (err.status === 401) onError(err)
      else setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title={isNew ? 'Add a booking' : `Edit booking #${booking.bookingNo}`} onClose={onClose} busy={busy} size="adm-form">
      <form onSubmit={submit} noValidate>
        <p className="adm-muted form-intro">Fill in the details the customer gave you on WhatsApp. Fields marked * are needed.</p>
        <div className="adm-grid">
          <label className="adm-field">
            <span>Customer name *</span>
            <input value={f.customerName} onChange={set('customerName')} placeholder="e.g. Kasun Perera" maxLength={80} autoFocus />
          </label>
          <label className={`adm-field${phoneError ? ' has-error' : ''}`}>
            <span>Phone / WhatsApp</span>
            <input type="tel" value={f.phone} onChange={set('phone')} onBlur={checkPhoneBox} placeholder="e.g. 077 123 4567" inputMode="tel" maxLength={20} aria-invalid={Boolean(phoneError)} />
            {phoneError && <small className="adm-field-error" role="alert">{phoneError}</small>}
          </label>
          <label className="adm-field span-2">
            <span>Vehicle</span>
            <select value={f.vehicleId} onChange={set('vehicleId')}>
              <option value="">— Choose a vehicle —</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.name}{v.regNo ? ` – ${v.regNo}` : ''}{v.price ? ` · ${v.price}/day` : ''}</option>)}
            </select>
          </label>
          <label className="adm-field">
            <span>Pick-up date *</span>
            <input type="date" value={f.startDate} onChange={set('startDate')} />
          </label>
          <label className="adm-field">
            <span>Return date *</span>
            <input type="date" value={f.endDate} min={f.startDate} onChange={set('endDate')} />
          </label>
          {days > 0 && <p className="span-2 form-note"><Icon name="calendar" size={16} /> {days} {days === 1 ? 'day' : 'days'}</p>}
          <label className="adm-field span-2">
            <span>Status</span>
            <select value={f.status} onChange={set('status')}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
          </label>
          <label className="adm-field span-2">
            <span>Notes <em>{f.notes.length}/300</em></span>
            <input value={f.notes} onChange={set('notes')} placeholder="Flight number, pick-up place, child seat…" maxLength={300} />
          </label>
        </div>
        {error && <p className="adm-alert is-error" role="alert">{error}</p>}
        <div className="adm-dialog-actions">
          <button type="button" className="adm-btn adm-btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="adm-btn adm-btn-primary" disabled={busy}>{busy ? 'Saving…' : isNew ? 'Save booking' : 'Save changes'}</button>
        </div>
      </form>
    </Modal>
  )
}
