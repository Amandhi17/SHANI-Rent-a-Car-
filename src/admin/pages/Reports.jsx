import { useEffect, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { api } from '../../api.js'
import LineChart from '../LineChart.jsx'
import { Change, PERIODS, trendLabel } from '../Dashboard.jsx'
import { Empty, PageHead, PdfButton, StatusBadge, Tip, money, shortMoney } from '../ui.jsx'

export default function ReportsPage({ token, onError }) {
  const [days, setDays] = useState(30)
  const [s, setS] = useState(null)

  useEffect(() => {
    let alive = true
    setS(null)
    api.stats(token, days).then((r) => alive && setS(r)).catch(onError)
    return () => { alive = false }
  }, [token, days, onError])

  const t = s?.totals
  const avg = t && t.bookings ? Math.round(t.revenue / t.bookings) : 0
  const maxV = Math.max(1, ...(s?.topVehicles || []).map((v) => v.bookings))
  const maxS = Math.max(1, ...(s?.byStatus || []).map((x) => x.count))

  return (
    <div>
      <PageHead kicker="Business insights" title="Reports" subtitle="See how your business is doing.">
        <label className="period">
          <Icon name="calendar" size={19} />
          <span className="sr-only">Time period</span>
          <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {PERIODS.map(([d, l]) => <option key={d} value={d}>{l}</option>)}
          </select>
        </label>
        <PdfButton disabled={!s} make={(pdf) => pdf.businessPdf({
          stats: s,
          periodLabel: PERIODS.find(([d]) => d === days)?.[1] || `Last ${days} days`,
          trend: s.trend.map((p) => ({ label: trendLabel(p.date, days), value: p.revenue })),
        })} />
      </PageHead>
      <Tip>Numbers count bookings by their pick-up date. Cancelled bookings are not included in revenue.</Tip>

      <div className="stat-row four">
        <div className="stat"><span className="stat-icon tone-blue"><Icon name="calendar" size={22} /></span><span className="stat-body"><span className="stat-label">Bookings</span><strong className="stat-value">{t?.bookings ?? '—'}</strong><Change value={t?.bookingsChange} /></span></div>
        <div className="stat"><span className="stat-icon tone-amber"><Icon name="barChart" size={22} /></span><span className="stat-body"><span className="stat-label">Revenue</span><strong className="stat-value">{t ? money(t.revenue) : '—'}</strong><Change value={t?.revenueChange} /></span></div>
        <div className="stat"><span className="stat-icon tone-purple"><Icon name="layers" size={22} /></span><span className="stat-body"><span className="stat-label">Average per booking</span><strong className="stat-value">{t ? money(avg) : '—'}</strong></span></div>
        <div className="stat"><span className="stat-icon tone-red"><Icon name="close" size={22} /></span><span className="stat-body"><span className="stat-label">Cancelled</span><strong className="stat-value">{t?.cancelled ?? '—'}</strong></span></div>
      </div>

      <section className="card">
        <div className="card-head"><h3><span className="card-ico"><Icon name="barChart" size={18} /></span>Revenue over time</h3></div>
        {s ? <LineChart data={s.trend.map((p) => ({ label: trendLabel(p.date, days), value: p.revenue }))} format={(v, axis) => (axis ? shortMoney(v) : money(v))} /> : <div className="skel" style={{ height: 260 }} />}
      </section>

      <div className="dash-grid">
        <section className="card">
          <div className="card-head"><h3><span className="card-ico"><Icon name="car" size={18} /></span>Most booked vehicles</h3></div>
          {!s ? <div className="skel" style={{ height: 180 }} /> : s.topVehicles.length === 0 ? <Empty icon="car" title="No bookings in this period" /> : (
            <ul className="bars">
              {s.topVehicles.map((v) => (
                <li key={v.name}>
                  <span className="bar-label"><strong>{v.name}</strong><span>{v.bookings} bookings · {money(v.revenue)}</span></span>
                  <span className="bar"><span style={{ width: `${(v.bookings / maxV) * 100}%` }} /></span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card">
          <div className="card-head"><h3><span className="card-ico"><Icon name="layers" size={18} /></span>Bookings by status</h3></div>
          {!s ? <div className="skel" style={{ height: 180 }} /> : (
            <ul className="bars">
              {s.byStatus.map((x) => (
                <li key={x.status}>
                  <span className="bar-label"><StatusBadge status={x.status} /><span>{x.count}</span></span>
                  <span className="bar"><span className={`b-${x.status.replace(' ', '').toLowerCase()}`} style={{ width: `${(x.count / maxS) * 100}%` }} /></span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
