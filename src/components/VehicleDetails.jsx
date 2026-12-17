import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { bookedUntilText, periodText, photo, photoAlt, vehicleImage, vehicleImages } from '../data/vehicles.js'
import { BUSINESS } from '../config.js'
import { vehicleMessage, waLink } from '../whatsapp.js'
import { openBooking } from '../booking.js'

/** Full details of one vehicle: large photo gallery, all specs, rate and booking buttons */
export default function VehicleDetails({ v, onClose }) {
  const photos = vehicleImages(v)
  const list = photos.length ? photos : [vehicleImage(v)]
  const isDrawing = photos.length === 0
  const [at, setAt] = useState(0)
  const n = list.length
  const go = (d) => setAt((x) => (x + d + n) % n)
  const dialog = useRef(null)
  const thumbs = useRef(null)

  // Esc closes, arrow keys change photo; the page behind does not scroll
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight' && n > 1) go(1)
      else if (e.key === 'ArrowLeft' && n > 1) go(-1)
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const opener = document.activeElement
    dialog.current?.focus()
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
      opener?.focus?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep the active thumbnail in view
  useEffect(() => {
    thumbs.current?.children[at]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [at])

  // Swipe on phones
  const touch = useRef(null)
  const onTouchStart = (e) => { touch.current = e.touches[0].clientX }
  const onTouchEnd = (e) => {
    if (touch.current == null || n < 2) return
    const dx = e.changedTouches[0].clientX - touch.current
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
    touch.current = null
  }

  const booked = v.available === false
  const specs = [
    { icon: 'users', label: 'Seats', value: `${v.seats} passengers` },
    { icon: 'gear', label: 'Transmission', value: v.gear === 'Auto' ? 'Automatic' : v.gear },
    { icon: 'fuel', label: 'Fuel type', value: v.fuel },
    { icon: 'snow', label: 'Air conditioning', value: v.ac ? 'Yes' : 'No' },
  ]

  return (
    <div className="vd-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="vd" role="dialog" aria-modal="true" aria-labelledby="vd-title" tabIndex={-1} ref={dialog}>
        <button type="button" className="vd-close" onClick={onClose} aria-label="Close details"><Icon name="close" size={17} /></button>

        {/* ── Gallery ── */}
        <div className="vd-gallery">
          <div className={`vd-main ${isDrawing ? 'is-drawing' : ''}`} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <div className="vd-track" style={{ transform: `translateX(-${at * 100}%)` }}>
              {list.map((url, k) => (
                <div className="vd-slide" key={url} aria-hidden={k !== at}>
                  {!isDrawing && <img className="vd-blur" src={photo(url, 400)} alt="" loading={k === 0 ? 'eager' : 'lazy'} decoding="async" />}
                  <img className="vd-photo" src={photo(url, 1400)} alt={photoAlt(v, k)} loading={k === 0 ? 'eager' : 'lazy'} decoding="async" />
                </div>
              ))}
            </div>
            {n > 1 && (
              <>
                <button type="button" className="vd-nav prev" onClick={() => go(-1)} aria-label="Previous photo"><Icon name="left" size={18} /></button>
                <button type="button" className="vd-nav next" onClick={() => go(1)} aria-label="Next photo"><Icon name="right" size={18} /></button>
                <span className="vd-count" aria-live="polite"><Icon name="image" size={13} /> {at + 1} / {n}</span>
              </>
            )}
            {isDrawing && <span className="vd-soon"><Icon name="image" size={15} /> Photos coming soon</span>}
          </div>
          {n > 1 && (
            <div className="vd-thumbs" ref={thumbs} role="tablist" aria-label="Photos">
              {list.map((url, k) => (
                <button key={url} type="button" role="tab" aria-selected={k === at} aria-label={`Photo ${k + 1}`} className={k === at ? 'on' : ''} onClick={() => setAt(k)}>
                  <img src={photo(url, 200)} alt="" loading="lazy" decoding="async" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Details ── */}
        <div className="vd-info">
          <div className="vd-head">
            <span className={`vd-status ${booked ? 'is-booked' : ''}`}>
              <span className="vd-dot" /> {booked ? `${bookedUntilText(v)} — ask us for other dates` : 'Available for booking'}
            </span>
            <p className="vd-eyebrow">{BUSINESS.name}</p>
            <h2 id="vd-title">{v.name}</h2>
            {v.note && <p className="vd-note">{v.note}</p>}
          </div>

          <p className="vd-label">Specifications</p>
          <ul className="vd-specs">
            {specs.map((s) => (
              <li key={s.label}>
                <span className="vd-spec-icon"><Icon name={s.icon} size={16} /></span>
                <span><small>{s.label}</small><strong>{s.value}</strong></span>
              </li>
            ))}
          </ul>

          {v.bookedDates?.length > 0 && (
            <div className="vd-busy">
              <span className="vd-busy-title"><Icon name="calendar" size={14} /> Already booked on</span>
              <ul>{v.bookedDates.map((p) => <li key={p.from + p.to}>{periodText(p)}</li>)}</ul>
            </div>
          )}

          <div className="vd-rate">
            <div>
              <small>Daily rate</small>
              {v.price ? <strong>{v.price}<span> / day</span></strong> : <strong className="ask">Rate on request</strong>}
            </div>
            <p>{v.price ? 'Final price depends on dates, mileage and driver option.' : 'Message us with your dates for the best rate.'}</p>
          </div>

          <p className="vd-label">Included with every rental</p>
          <ul className="vd-perks">
            <li><Icon name="check" size={13} /> Self-drive or with a friendly local driver</li>
            <li><Icon name="check" size={13} /> Airport pickup and drop-off on request</li>
            <li><Icon name="check" size={13} /> Clean, serviced and checked before every trip</li>
          </ul>

          <div className="vd-actions">
            <button type="button" className="btn btn-wa" onClick={() => { onClose(); openBooking(v.name) }}>
              <Icon name="calendar" size={16} /> Book this vehicle
            </button>
            <a className="btn btn-outline" href={waLink(vehicleMessage(v))} target="_blank" rel="noreferrer">
              <Icon name="whatsapp" size={16} /> Ask a question
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
