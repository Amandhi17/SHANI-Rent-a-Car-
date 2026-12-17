import { useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { api } from '../api.js'
import { vehicleImages } from '../data/vehicles.js'
import { shrinkPhotos } from './shrinkPhoto.js'

const GEARS = ['Auto', 'Manual']
const FUELS = ['Petrol', 'Diesel', 'Hybrid', 'Electric']
const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_MB = 20 // photos are made smaller before upload
const MAX_IMAGES = 10
const NOTE_MAX = 140

let keySeq = 0
const nextKey = () => `img${++keySeq}`

export default function VehicleForm({ vehicle, token, onClose, onSaved, onAuthError }) {
  const isNew = !vehicle
  const [f, setF] = useState({
    name: vehicle?.name || '',
    seats: vehicle?.seats ?? '',
    gear: vehicle?.gear || '',
    fuel: vehicle?.fuel || '',
    price: vehicle?.price || '',
    regNo: vehicle?.regNo || '',
    note: vehicle?.note || '',
    ac: vehicle?.ac ?? true,
    available: vehicle?.available ?? true,
  })
  // Photos in display order. Saved ones have `saved: true`; new ones carry the picked file.
  const [photos, setPhotos] = useState(() => (vehicle ? vehicleImages(vehicle) : []).map((url) => ({ key: nextKey(), url, saved: true })))
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [photoMsg, setPhotoMsg] = useState('')
  const [tried, setTried] = useState(false)
  const fileInput = useRef(null)
  const blobs = useRef(new Set())

  // Close with Esc
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  // Free preview URLs when the form closes
  useEffect(() => () => blobs.current.forEach((u) => URL.revokeObjectURL(u)), [])

  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const addFiles = (list) => {
    const files = Array.from(list || [])
    if (!files.length) return
    const room = MAX_IMAGES - photos.length
    const good = []
    const notes = []
    for (const file of files) {
      if (!OK_TYPES.includes(file.type)) { notes.push(`“${file.name}” is not a JPG, PNG or WEBP photo.`); continue }
      if (file.size > MAX_MB * 1024 * 1024) { notes.push(`“${file.name}” is larger than ${MAX_MB} MB.`); continue }
      if (good.length >= room) { notes.push(`Only ${MAX_IMAGES} photos are allowed, so some were not added.`); break }
      const url = URL.createObjectURL(file)
      blobs.current.add(url)
      good.push({ key: nextKey(), url, file })
    }
    if (good.length) setPhotos((p) => [...p, ...good])
    setPhotoMsg(notes.join(' '))
    if (fileInput.current) fileInput.current.value = ''
  }

  const removePhoto = (key) => setPhotos((p) => p.filter((x) => x.key !== key))
  const makeCover = (key) => setPhotos((p) => {
    const i = p.findIndex((x) => x.key === key)
    return i <= 0 ? p : [p[i], ...p.slice(0, i), ...p.slice(i + 1)]
  })

  // Field checks, shown under each field after the first “Add” click
  const seatsNum = Number(f.seats)
  const errs = {
    name: !f.name.trim() && 'Please enter the vehicle name.',
    seats: !(Number.isInteger(seatsNum) && seatsNum >= 1 && seatsNum <= 60) && 'Enter a number from 1 to 60.',
    gear: !f.gear && 'Please choose one.',
    fuel: !f.fuel && 'Please choose one.',
    note: !f.note.trim() && 'Please write a short description.',
  }
  const show = (k) => tried && errs[k]
  const hasErrs = Object.values(errs).some(Boolean)
  const message = error || (tried && hasErrs ? 'Please fill in the fields marked in red.' : '')

  const submit = async (e) => {
    e.preventDefault()
    setTried(true)
    setError('')
    if (hasErrs) return

    setBusy(true)
    setError('')
    try {
      // Make new photos smaller first so the upload is quick and fits the server limit
      const fresh = photos.filter((p) => !p.saved)
      const small = await shrinkPhotos(fresh.map((p) => p.file))
      const form = new FormData()
      Object.entries(f).forEach(([k, v]) => form.append(k, String(v).trim()))
      const layout = []
      let n = 0
      for (const p of photos) {
        if (p.saved) layout.push({ keep: p.url })
        else { form.append('images', small[n]); layout.push({ new: n++ }) }
      }
      form.append('imageLayout', JSON.stringify(layout))

      const saved = isNew ? await api.createVehicle(form, token) : await api.updateVehicle(vehicle.id, form, token)
      onSaved(saved, isNew)
    } catch (err) {
      if (err.status === 401) onAuthError(err)
      else setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const newCount = photos.filter((p) => !p.saved).length

  return (
    <div className="adm-modal vf-modal" role="dialog" aria-modal="true" aria-labelledby="vf-title" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose() }}>
      <form className="vf" onSubmit={submit} noValidate>
        <svg className="vf-deco" viewBox="0 0 400 160" preserveAspectRatio="none" aria-hidden="true">
          <path d="M150 0 C 230 60, 320 110, 400 140 L400 0 Z" fill="#E4F1E6" />
          <path d="M250 0 C 300 50, 350 85, 400 100 L400 0 Z" fill="#CFE6D3" />
        </svg>

        <header className="vf-head">
          <span className="vf-head-icon"><Icon name="car" size={28} /></span>
          <div>
            <h2 id="vf-title">{isNew ? 'Add New Vehicle' : 'Edit Vehicle'}</h2>
            <p>{isNew ? 'Add vehicle details and images to display on your website.' : `Update the details and photos of ${vehicle.name}.`}</p>
          </div>
          <button type="button" className="vf-close" onClick={onClose} aria-label="Close" disabled={busy}><Icon name="close" size={20} /></button>
        </header>

        <div className="vf-body">
          {/* ── Photos ── */}
          <section className="vf-photos" aria-labelledby="vf-photos-title">
            <div className="vf-sec-head">
              <h3 id="vf-photos-title"><Icon name="image" size={20} /> Vehicle Images</h3>
              <span className="vf-chip">Multiple images</span>
            </div>

            <div
              className={`vf-drop ${dragging ? 'is-over' : ''} ${photos.length >= MAX_IMAGES ? 'is-full' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files) }}
            >
              <span className="vf-drop-icon"><Icon name="imagePlus" size={40} /></span>
              <strong>Upload Vehicle Images</strong>
              <span className="vf-drop-sub">Add one or more images (JPG, PNG or WEBP)<br />Max {MAX_MB} MB per image</span>
              <button type="button" className="adm-btn adm-btn-primary vf-choose" onClick={() => fileInput.current?.click()} disabled={photos.length >= MAX_IMAGES || busy}>
                <Icon name="upload" size={17} /> Choose Images
              </button>
              <span className="vf-drop-or">or drag and drop photos here</span>
              <input ref={fileInput} type="file" accept={OK_TYPES.join(',')} multiple hidden onChange={(e) => addFiles(e.target.files)} />
            </div>

            {photoMsg && <p className="vf-photo-msg" role="status">{photoMsg}</p>}

            {photos.length > 0 ? (
              <ul className="vf-thumbs">
                {photos.map((p, i) => (
                  <li key={p.key} className={i === 0 ? 'is-cover' : ''}>
                    <img src={p.url} alt={`Photo ${i + 1}`} />
                    {i === 0
                      ? <span className="vf-cover-tag"><Icon name="star" size={12} /> Cover</span>
                      : <button type="button" className="vf-make-cover" onClick={() => makeCover(p.key)} disabled={busy}>Make cover</button>}
                    <button type="button" className="vf-remove" onClick={() => removePhoto(p.key)} aria-label={`Remove photo ${i + 1}`} disabled={busy}>
                      <Icon name="close" size={13} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="vf-nophotos">No photos yet. Until you add one, the website shows a simple drawing of the vehicle type.</p>
            )}

            <div className="vf-count">
              <span>{photos.length} {photos.length === 1 ? 'image' : 'images'} selected</span>
              <span>(Max {MAX_IMAGES} images)</span>
            </div>
            {photos.length > 1 && <p className="vf-hint">The <strong>Cover</strong> photo is shown first on the website. Click “Make cover” on another photo to change it.</p>}
          </section>

          {/* ── Details ── */}
          <section className="vf-details" aria-labelledby="vf-details-title">
            <h3 id="vf-details-title" className="vf-title-line">Vehicle Details</h3>

            <div className="vf-grid">
              <label className={`vf-field span-2 ${show('name') ? 'has-err' : ''}`}>
                <span>Vehicle Name <b>*</b></span>
                <input value={f.name} onChange={set('name')} placeholder="e.g. Toyota Axio" maxLength={80} />
                {show('name') && <small>{errs.name}</small>}
              </label>

              <label className={`vf-field ${show('seats') ? 'has-err' : ''}`}>
                <span>Seats <b>*</b></span>
                <input type="number" inputMode="numeric" min="1" max="60" value={f.seats} onChange={set('seats')} placeholder="e.g. 5" />
                {show('seats') && <small>{errs.seats}</small>}
              </label>

              <label className={`vf-field ${show('gear') ? 'has-err' : ''}`}>
                <span>Transmission <b>*</b></span>
                <select value={f.gear} onChange={set('gear')} className={f.gear ? '' : 'is-empty'}>
                  <option value="" disabled>Select transmission</option>
                  {GEARS.map((g) => <option key={g} value={g}>{g === 'Auto' ? 'Auto' : 'Manual'}</option>)}
                </select>
                {show('gear') && <small>{errs.gear}</small>}
              </label>

              <label className={`vf-field ${show('fuel') ? 'has-err' : ''}`}>
                <span>Fuel <b>*</b></span>
                <select value={f.fuel} onChange={set('fuel')} className={f.fuel ? '' : 'is-empty'}>
                  <option value="" disabled>Select fuel</option>
                  {FUELS.map((x) => <option key={x}>{x}</option>)}
                </select>
                {show('fuel') && <small>{errs.fuel}</small>}
              </label>
              <label className="vf-field">
                <span>Number Plate <em>optional</em></span>
                <input value={f.regNo} onChange={set('regNo')} placeholder="e.g. KX-6842" maxLength={20} style={{ textTransform: 'uppercase' }} />
                <i>Only you see this. Not shown on the website.</i>
              </label>

              <label className="vf-field span-2">
                <span>Daily Rate <em>optional</em></span>
                <input value={f.price} onChange={set('price')} placeholder="e.g. Rs. 9,500" maxLength={40} />
                <i>Leave empty to show “Rate on request” on the website.</i>
              </label>

              <label className={`vf-field span-2 ${show('note') ? 'has-err' : ''}`}>
                <span>Short Description <b>*</b></span>
                <textarea rows={3} value={f.note} onChange={set('note')} placeholder="e.g. Comfortable and reliable for city and long trips…" maxLength={NOTE_MAX} />
                <span className="vf-under">
                  {show('note') ? <small>{errs.note}</small> : <span />}
                  <span className="vf-counter">{f.note.length} / {NOTE_MAX}</span>
                </span>
              </label>
            </div>

            <div className="vf-toggles">
              <label className="vf-toggle">
                <Icon name="snow" size={22} />
                <span>Air Conditioned</span>
                <input type="checkbox" checked={f.ac} onChange={set('ac')} />
                <span className="vf-switch" aria-hidden="true"><span /></span>
              </label>
              <span className="vf-toggles-sep" aria-hidden="true" />
              <label className="vf-toggle">
                <Icon name="calendarCheck" size={22} />
                <span>Available for Booking</span>
                <input type="checkbox" checked={f.available} onChange={set('available')} />
                <span className="vf-switch" aria-hidden="true"><span /></span>
              </label>
            </div>
          </section>
        </div>

        {message && <p className="adm-alert is-error vf-error" role="alert">{message}</p>}

        <footer className="vf-foot">
          <button type="button" className="adm-btn adm-btn-ghost vf-cancel" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="adm-btn adm-btn-primary vf-submit" disabled={busy}>
            {busy
              ? (newCount ? `Uploading ${newCount} ${newCount === 1 ? 'photo' : 'photos'}…` : 'Saving…')
              : (<><Icon name={isNew ? 'plus' : 'check'} size={19} /> {isNew ? 'Add Vehicle' : 'Save Changes'}</>)}
          </button>
        </footer>
      </form>
    </div>
  )
}
