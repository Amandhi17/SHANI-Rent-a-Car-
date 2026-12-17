import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { api } from '../api.js'
import LineChart from './LineChart.jsx'
import { Empty, StatusBadge, fmtDay, money, shortMoney } from './ui.jsx'

export const PERIODS = [[7, 'Last 7 days'], [30, 'Last 30 days'], [90, 'Last 3 months'], [365, 'Last 12 months']]

export function trendLabel(date, days) {
  const d = new Date(date)
  return days === 365 ? d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }) : fmtDay(d)
}

export function Change({ value }) {
  if (value === null || value === undefined) return null
  const up = value >= 0
  return (
    <span className={`chg ${up ? 'up' : 'down'}`} title="Compared with the previous period">
      <Icon name={up ? 'arrowUp' : 'arrowDown'} size={15} /> {up ? '+' : ''}{value}%
    </span>
  )
}

export default function Dashboard({ token, go, onError, pendingCount = 0 }) {
  const [days, setDays] = useState(30)
  const [s, setS] = useState(null)
  const [mode, setMode] = useState('bookings')

  useEffect(() => {
    let alive = true
    api.stats(token, days).then((r) => alive && setS(r)).catch(onError)
    return () => { alive = false }
  }, [token, days, onError])

  const t = s?.totals
  const cards = [
    { icon: 'car', label: 'Total Vehicles', value: t?.vehicles, go: 'vehicles', tone: 'green' },
    { icon: 'checkCircle', label: 'Available Vehicles', value: t?.availableVehicles, go: 'vehicles', tone: 'mint' },
    { icon: 'calendar', label: 'Active Bookings', value: t?.activeBookings, change: t?.bookingsChange, go: 'bookings', tone: 'blue' },
    { icon: 'users', label: 'Total Customers', value: t?.customers, go: 'customers', tone: 'purple' },
    { icon: 'barChart', label: 'Revenue', value: t ? money(t.revenue) : undefined, change: t?.revenueChange, go: 'reports', wide: true, tone: 'amber' },
  ]
  const chart = (s?.trend || []).map((p) => ({ label: trendLabel(p.date, days), value: mode === 'bookings' ? p.bookings : p.revenue }))
  const todayList = s ? [
    ...s.today.pickups.map((b) => ({ b, what: 'Pick-up' })),
    ...s.today.returns.map((b) => ({ b, what: 'Return' })),
  ] : []

  return (
    <div className="dash">
      <div className="pg-head">
        <div>
          <p className="pg-kicker">Welcome back! <span aria-hidden="true">👋</span></p>
          <h1>Manage Your Rental Business</h1>
          <p className="pg-sub">Here’s what’s happening with your fleet today.</p>
        </div>
        <label className="period">
          <Icon name="calendar" size={19} />
          <span className="sr-only">Time period</span>
          <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {PERIODS.map(([d, l]) => <option key={d} value={d}>{l}</option>)}
          </select>
        </label>
      </div>

      {pendingCount > 0 && (
        <button className="enq-banner" onClick={() => go('bookings', 'pending')}>
          <span className="enq-banner-icon"><Icon name="calendar" size={22} /></span>
          <span className="enq-banner-text">
            <strong>{pendingCount} new booking {pendingCount === 1 ? 'request' : 'requests'} waiting for confirmation</strong>
            <span>Customers booked from your website. Check the details and click Confirm.</span>
          </span>
          <span className="enq-banner-go">View <Icon name="right" size={16} /></span>
        </button>
      )}

      <div className="stat-row">
        {cards.map((c) => (
          <button key={c.label} className={`stat ${c.wide ? 'stat-wide' : ''}`} onClick={() => go(c.go)} title={`Open ${c.go}`}>
            <span className={`stat-icon tone-${c.tone}`}><Icon name={c.icon} size={22} /></span>
            <span className="stat-body">
              <span className="stat-label">{c.label}</span>
              <strong className="stat-value">{c.value ?? '—'}</strong>
              <Change value={c.change} />
            </span>
          </button>
        ))}
      </div>

      <div className="quick">
        <span className="quick-label">Quick actions:</span>
        <button className="adm-btn adm-btn-primary" onClick={() => go('bookings', 'add')}><Icon name="plus" size={16} /> Add a booking</button>
        <button className="adm-btn adm-btn-ghost" onClick={() => go('vehicles', 'add')}><Icon name="car" size={16} /> Add a vehicle</button>
        <button className="adm-btn adm-btn-ghost" onClick={() => go('bookings')}><Icon name="calendar" size={16} /> See all bookings</button>
      </div>

      <div className="dash-grid">
        <section className="card">
          <div className="card-head">
            <h3><span className="card-ico"><Icon name="barChart" size={18} /></span>{mode === 'bookings' ? 'Booking Trend' : 'Revenue Trend'}</h3>
            <div className="toggle" role="tablist" aria-label="Chart type">
              <button role="tab" aria-selected={mode === 'bookings'} className={mode === 'bookings' ? 'on' : ''} onClick={() => setMode('bookings')}>Bookings</button>
              <button role="tab" aria-selected={mode === 'revenue'} className={mode === 'revenue' ? 'on' : ''} onClick={() => setMode('revenue')}>Revenue</button>
            </div>
          </div>
          {s ? (
            <LineChart data={chart} format={(v, axis) => (mode === 'revenue' ? (axis ? shortMoney(v) : money(v)) : axis ? v : `${v} booking${v === 1 ? '' : 's'}`)} />
          ) : <div className="skel" style={{ height: 260 }} />}
        </section>

        <section className="card">
          <div className="card-head">
            <h3><span className="card-ico"><Icon name="calendar" size={18} /></span>Recent Bookings</h3>
            <button className="link-btn" onClick={() => go('bookings')}>View All <Icon name="arrow" size={17} /></button>
          </div>
          {!s ? <div className="skel" style={{ height: 220 }} /> : s.recent.length === 0 ? (
            <Empty icon="calendar" title="No bookings yet" text="When a customer confirms on WhatsApp, add the booking here."
              action={<button className="adm-btn adm-btn-primary" onClick={() => go('bookings', 'add')}><Icon name="plus" size={16} /> Add a booking</button>} />
          ) : (
            <div className="tbl-wrap">
              <table className="tbl tbl-big tbl-recent">
                <thead><tr><th>Booking ID</th><th>Vehicle</th><th>Customer</th><th>Dates</th><th>Status</th></tr></thead>
                <tbody>
                  {s.recent.map((b) => (
                    <tr key={b.id}>
                      <td className="mono bk-id" data-l="Booking">#{b.bookingNo}</td>
                      <td data-l="Vehicle">{b.vehicleName || '—'}</td>
                      <td data-l="Customer">{b.customerName}</td>
                      <td className="nowrap" data-l="Dates"><span className="rec-dates"><Icon name="calendar" size={15} /> {fmtDay(b.startDate)} – {fmtDay(b.endDate)}</span></td>
                      <td data-l="Status"><StatusBadge status={b.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <section className="card today">
        <div className="card-head">
          <h3><span className="card-ico"><Icon name="clock" size={18} /></span>Today’s schedule</h3>
          {s && <span className="adm-muted">{todayList.length} {todayList.length === 1 ? 'task' : 'tasks'}</span>}
        </div>
        {!s ? <div className="skel" style={{ height: 60 }} /> : todayList.length === 0 ? (
          <p className="adm-muted">No vehicles to hand over or collect today.</p>
        ) : (
          <ul className="today-list">
            {todayList.map(({ b, what }) => (
              <li key={b.id + what}>
                <span className={`today-tag ${what === 'Return' ? 'ret' : ''}`}>{what}</span>
                <strong>{b.customerName}</strong>
                <span className="adm-muted">{b.vehicleName || 'Vehicle'}</span>
                {b.phone && <a className="link-btn" href={`tel:${b.phone}`}><Icon name="phone" size={16} /> {b.phone}</a>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
