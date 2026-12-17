import { useState } from 'react'
import Icon from './Icon.jsx'
import { bookedUntilText, photo, photoAlt, vehicleImage, vehicleImages } from '../data/vehicles.js'
import { openBooking } from '../booking.js'
import { BUSINESS } from '../config.js'
import { waLink } from '../whatsapp.js'
import VehicleDetails from './VehicleDetails.jsx'

/** Cover photo, with arrows and dots to browse the rest when a vehicle has several photos */
function CarPhotos({ v, onOpen }) {
  const photos = vehicleImages(v)
  const [i, setI] = useState(0)
  const n = photos.length
  const at = n ? i % n : 0
  const go = (d) => setI((x) => (x + d + n) % n)
  return (
    <div className={`car-img ${n ? 'is-photo' : ''}`}>
      {v.available === false && <span className="car-booked">{bookedUntilText(v)}</span>}
      {n ? (
        <div className="car-slides" style={{ transform: `translateX(-${at * 100}%)` }} onClick={onOpen}>
          {photos.map((url, k) => (
            <img key={url} src={photo(url, 720)} alt={photoAlt(v, k)} loading="lazy" decoding="async" aria-hidden={k !== at} />
          ))}
        </div>
      ) : (
        <img src={vehicleImage(v)} alt={photoAlt(v)} loading="lazy" decoding="async" />
      )}
      {n > 1 && (
        <>
          <button type="button" className="car-nav prev" onClick={() => go(-1)} aria-label={`Previous photo of ${v.name}`}><Icon name="left" size={18} /></button>
          <button type="button" className="car-nav next" onClick={() => go(1)} aria-label={`Next photo of ${v.name}`}><Icon name="right" size={18} /></button>
          <span className="car-dots" aria-label={`Photo ${at + 1} of ${n}`}>
            {photos.map((url, k) => <span key={url} className={k === at ? 'on' : ''} />)}
          </span>
        </>
      )}
    </div>
  )
}

function VehicleCard({ v, onOpen }) {
  return (
    <article className={`car ${v.available === false ? 'is-booked' : ''}`}>
      <CarPhotos v={v} onOpen={onOpen} />
      <div className="car-body">
        <h3>{v.name}</h3>
        {v.note && <p className="car-note">{v.note}</p>}
        <ul className="specs">
          <li><Icon name="users" size={17} /> {v.seats} seats</li>
          <li><Icon name="gear" size={17} /> {v.gear}</li>
          <li><Icon name="fuel" size={17} /> {v.fuel}</li>
          {v.ac && <li><Icon name="snow" size={17} /> A/C</li>}
        </ul>
        <div className="car-foot">
          <div className="price">
            {v.price ? (<><strong>{v.price}</strong><span>/ day</span></>) : (<span className="ask">Rate on request</span>)}
          </div>
          <div className="car-actions">
            <button type="button" className="btn btn-outline btn-sm" onClick={onOpen} aria-haspopup="dialog">
              <Icon name="eye" size={17} /> Details
            </button>
            <button type="button" className="btn btn-wa btn-sm" onClick={() => openBooking(v.name)} aria-haspopup="dialog">
              <Icon name="whatsapp" size={18} /> Book
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}

function SkeletonCard() {
  return (
    <div className="car car-skeleton" aria-hidden="true">
      <div className="car-img" />
      <div className="car-body"><span /><span /><span /></div>
    </div>
  )
}

export default function Fleet({ vehicles = [], loading = false, failed = false, onRetry }) {
  const list = vehicles
  const [open, setOpen] = useState(null)

  return (
    <section className="sec fleet" id="fleet" aria-labelledby="fleet-title">
      <div className="wrap">
        <div className="sec-head">
          <div>
            <p className="eyebrow">Our fleet</p>
            <h2 id="fleet-title">Find the right ride for your trip</h2>
          </div>
        </div>
        {failed ? (
          <div className="cars-empty cars-retry" role="status">
            <p><strong>Our vehicle list is taking a little longer to load.</strong> We’ll keep trying — or message us and we’ll share what’s available.</p>
            <div className="cars-retry-actions">
              <button type="button" className="btn btn-outline" onClick={onRetry}><Icon name="refresh" size={16} /> Try again</button>
              <a className="btn btn-wa" href={waLink(`Hello ${BUSINESS.name}, could you please share the vehicles available for rent?`)} target="_blank" rel="noreferrer">
                <Icon name="whatsapp" size={16} /> Ask on WhatsApp
              </a>
            </div>
          </div>
        ) : (
          <div className="cars" aria-busy={loading}>
            {loading
              ? [0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)
              : list.map((v) => <VehicleCard key={v.id} v={v} onOpen={() => setOpen(v)} />)}
          </div>
        )}
        {!loading && list.length === 0 && (
          <p className="cars-empty">No vehicles listed right now — message us on WhatsApp and we’ll find one for you.</p>
        )}
        {open && <VehicleDetails v={open} onClose={() => setOpen(null)} />}
        <p className="fine">Ask us about other models — more vehicles are available on request.</p>
      </div>
    </section>
  )
}
