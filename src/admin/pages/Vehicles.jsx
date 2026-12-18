import { useCallback, useEffect, useMemo, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { api } from '../../api.js'
import { vehicleImage, vehicleImages } from '../../data/vehicles.js'
import VehicleForm from '../VehicleForm.jsx'
import { Confirm, Empty, PageHead, PdfButton, Tip, fmtDay } from '../ui.jsx'

export default function VehiclesPage({ token, notify, onError, intent, clearIntent }) {
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(intent === 'add' ? {} : null) // {} = new, vehicle = edit
  const [deleting, setDeleting] = useState(null)
  const [busyId, setBusyId] = useState('')

  useEffect(() => { if (intent) clearIntent() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(() => {
    setLoading(true)
    api.vehicles(token).then(setVehicles).catch(onError).finally(() => setLoading(false))
  }, [onError])
  useEffect(load, [load])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return vehicles.filter((v) => !q || v.name.toLowerCase().includes(q) || (v.regNo || '').toLowerCase().includes(q))
  }, [vehicles, query])

  const toggleAvailable = async (v) => {
    setBusyId(v.id)
    const form = new FormData()
    form.append('available', String(!v.available))
    try {
      const updated = await api.updateVehicle(v.id, form, token)
      setVehicles((l) => l.map((x) => (x.id === v.id ? { ...updated, onRent: v.onRent, bookedDates: v.bookedDates } : x)))
      notify(`${v.name} is now ${updated.available ? 'available' : 'hidden as not available'}`)
    } catch (err) { onError(err) } finally { setBusyId('') }
  }

  const confirmDelete = async () => {
    const v = deleting
    setBusyId(v.id)
    try {
      await api.deleteVehicle(v.id, token)
      setVehicles((l) => l.filter((x) => x.id !== v.id))
      notify(`${v.name} deleted`)
      setDeleting(null)
    } catch (err) { onError(err) } finally { setBusyId('') }
  }

  const onSaved = (saved, isNew) => {
    setVehicles((l) => (isNew ? [...l, saved] : l.map((x) => (x.id === saved.id ? saved : x))))
    setEditing(null)
    notify(isNew ? `${saved.name} added to your fleet` : `${saved.name} saved`)
  }

  return (
    <div>
      <PageHead kicker="Your fleet" title="Your vehicles" subtitle="These are the vehicles customers see on your website.">
        <PdfButton disabled={loading} make={(pdf) => pdf.vehiclesPdf({ vehicles: shown, query })} />
        <button className="adm-btn adm-btn-primary" onClick={() => setEditing({})}><Icon name="plus" size={18} /> Add vehicle</button>
      </PageHead>
      <Tip>Vehicles are blocked on the website <strong>automatically</strong> when you confirm a booking, and freed when you click <strong>Mark returned</strong>. Use the switch only to hide a vehicle for other reasons, like repairs.</Tip>

      <div className="adm-toolbar">
        <label className="adm-search">
          <Icon name="search" size={17} />
          <input type="search" placeholder="Search by name or number plate…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search vehicles" />
        </label>
      </div>

      {loading ? <div className="skel" style={{ height: 300 }} /> : shown.length === 0 ? (
        <Empty icon="car" title={vehicles.length === 0 ? 'No vehicles yet' : 'No vehicles match your search'}
          text={vehicles.length === 0 ? 'Add your first vehicle to show it on the website.' : 'Try a different name or number plate.'}
          action={vehicles.length === 0 && <button className="adm-btn adm-btn-primary" onClick={() => setEditing({})}><Icon name="plus" size={18} /> Add vehicle</button>} />
      ) : (
        <ul className="adm-list">
          {shown.map((v) => (
            <li key={v.id} className={`adm-row ${busyId === v.id ? 'is-busy' : ''}`}>
              <img className="adm-thumb" src={vehicleImage(v)} alt="" />
              <div className="adm-info">
                <strong>{v.name}</strong>
                <span className="adm-meta">
                  {v.regNo && <span className="adm-reg">{v.regNo}</span>}{v.seats} seats · {v.gear} · {v.fuel}{v.ac ? ' · A/C' : ''}
                </span>
                {vehicleImages(v).length === 0
                  ? <span className="adm-nophoto"><Icon name="image" size={14} /> No photo yet — click edit to add photos</span>
                  : <span className="adm-photocount"><Icon name="image" size={14} /> {vehicleImages(v).length} {vehicleImages(v).length === 1 ? 'photo' : 'photos'}</span>}
                {v.onRent && (
                  <span className={`adm-onrent ${v.onRent.overdue ? 'is-late' : ''}`}>
                    <Icon name="key" size={14} /> {v.onRent.overdue ? 'Overdue — not marked returned' : `On rent until ${fmtDay(v.onRent.until)}`} · #{v.onRent.bookingNo}
                  </span>
                )}
                {!v.onRent && v.bookedDates?.length > 0 && (
                  <span className="adm-onrent is-next"><Icon name="calendar" size={14} /> Next booking {fmtDay(v.bookedDates[0].from)} – {fmtDay(v.bookedDates[0].to)}</span>
                )}
              </div>
              <div className="adm-price">{v.price || <span className="adm-muted">No price</span>}</div>
              <label className="adm-switch" title="Show as available on the website">
                <input type="checkbox" checked={!!v.available} onChange={() => toggleAvailable(v)} disabled={busyId === v.id} />
                <span className="track"><span /></span>
                <span className="lbl">{v.available ? 'Available' : 'Hidden'}</span>
              </label>
              <div className="adm-actions">
                <button className="adm-icon" onClick={() => setEditing(v)} aria-label={`Edit ${v.name}`} title="Edit"><Icon name="edit" size={18} /></button>
                <button className="adm-icon danger" onClick={() => setDeleting(v)} aria-label={`Delete ${v.name}`} title="Delete"><Icon name="trash" size={18} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && <VehicleForm vehicle={editing.id ? editing : null} token={token} onClose={() => setEditing(null)} onSaved={onSaved} onAuthError={onError} />}
      {deleting && (
        <Confirm title={`Delete ${deleting.name}?`} text="This removes the vehicle and all its photos from the website. This can’t be undone."
          confirmLabel="Delete vehicle" busy={busyId === deleting.id} onConfirm={confirmDelete} onCancel={() => setDeleting(null)} />
      )}
    </div>
  )
}
