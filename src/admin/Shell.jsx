import { useCallback, useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { api } from '../api.js'
import { fmtDay, timeAgo } from './ui.jsx'
import Dashboard from './Dashboard.jsx'
import VehiclesPage from './pages/Vehicles.jsx'
import BookingsPage from './pages/Bookings.jsx'
import CustomersPage from './pages/Customers.jsx'
import ReportsPage from './pages/Reports.jsx'
import SettingsPage from './pages/Settings.jsx'

const PAGES = {
  dashboard: { label: 'Dashboard', icon: 'home', title: 'Admin Dashboard', C: Dashboard },
  vehicles: { label: 'Vehicles', icon: 'car', title: 'Vehicles', C: VehiclesPage },
  bookings: { label: 'Bookings', icon: 'calendar', title: 'Bookings', C: BookingsPage },
  customers: { label: 'Customers', icon: 'users', title: 'Customers', C: CustomersPage },
  reports: { label: 'Reports', icon: 'barChart', title: 'Reports', C: ReportsPage },
  settings: { label: 'Settings', icon: 'settings', title: 'Settings', C: SettingsPage },
}
const MAIN_NAV = ['dashboard', 'bookings', 'vehicles', 'customers', 'reports']

const readPage = () => {
  const p = window.location.hash.replace('#', '')
  return PAGES[p] ? p : 'dashboard'
}

export default function Shell({ token, email, onLogout }) {
  const [page, setPage] = useState(readPage)
  const [intent, setIntent] = useState(null) // e.g. open "Add booking" straight away
  const [menuOpen, setMenuOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const timer = useRef(0)
  const [reqs, setReqs] = useState({ pending: 0, latest: [] })

  // Booking requests waiting for confirmation: menu badge + bell; checked every minute
  const refreshBadge = useCallback(() => {
    api.bookingSummary(token).then(setReqs).catch(() => {})
  }, [token])
  useEffect(() => {
    refreshBadge()
    const t = setInterval(refreshBadge, 60_000)
    return () => clearInterval(t)
  }, [refreshBadge])

  useEffect(() => {
    const onHash = () => { setPage(readPage()); setMenuOpen(false) }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => { document.title = `${PAGES[page].title} · Shani Admin` }, [page])

  const go = useCallback((p, nextIntent = null) => {
    setIntent(nextIntent)
    if (readPage() === p) setPage(p)
    else window.location.hash = p
    window.scrollTo(0, 0)
  }, [])

  const notify = useCallback((message, type = 'ok') => {
    clearTimeout(timer.current)
    setToast({ message, type })
    timer.current = setTimeout(() => setToast(null), 3500)
  }, [])

  // A 401 means the login expired → back to the login screen; other errors show as a message
  const onError = useCallback((err) => {
    if (err?.status === 401) onLogout('Your session has expired. Please log in again.')
    else notify(err?.message || 'Something went wrong.', 'error')
  }, [onLogout, notify])

  const Page = PAGES[page].C
  const props = { token, go, notify, onError, intent, clearIntent: () => setIntent(null), refreshBadge, pendingCount: reqs.pending }

  return (
    <div className={`shell ${menuOpen ? 'menu-open' : ''}`}>
      <aside className="side" aria-label="Admin menu">
        <a href="#dashboard" className="side-brand" onClick={() => go('dashboard')}>
          <img src="/logo-sidebar.webp" alt="Shani Rent A Car And Tours" width="400" height="201" />
        </a>
        <nav className="side-nav">
          {MAIN_NAV.map((k) => <NavItem key={k} k={k} active={page === k} badge={k === 'bookings' ? reqs.pending : 0} />)}
          <hr />
          <NavItem k="settings" active={page === 'settings'} />
        </nav>
        <div className="side-foot">
          <button type="button" className="side-logout" onClick={() => onLogout('')}>
            <Icon name="logout" size={19} /> <span>Log out</span>
          </button>
        </div>
        <svg className="side-hill" viewBox="0 0 240 120" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 40 C 60 60, 150 110, 240 120 L0 120 Z" fill="#2E7A4A" opacity=".5" />
          <path d="M0 70 C 70 84, 140 112, 220 120 L0 120 Z" fill="#3B8F57" opacity=".45" />
        </svg>
      </aside>
      <button className="side-scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} />

      <div className="main">
        <header className="topbar-a">
          <button className="menu-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Icon name="menu" size={24} /></button>
          <h2 className="top-title">{PAGES[page].title}</h2>
          <div className="top-right">
            <a className="top-link" href="/" target="_blank" rel="noreferrer"><Icon name="external" size={19} /> <span>View Website</span></a>
            <span className="top-sep" />
            <Notifications token={token} go={go} reqs={reqs} />
            <span className="top-sep" />
            <ProfileMenu email={email} go={go} onLogout={onLogout} />
          </div>
        </header>

        <main className="content">
          <Page key={page} {...props} />
        </main>
      </div>

      {toast && (
        <div className={`adm-toast ${toast.type === 'error' ? 'is-error' : ''}`} role="status">
          <Icon name={toast.type === 'error' ? 'info' : 'check'} size={18} /> {toast.message}
        </div>
      )}
    </div>
  )
}

function NavItem({ k, active, badge = 0 }) {
  const p = PAGES[k]
  return (
    <a href={`#${k}`} className={`side-item ${active ? 'on' : ''}`} aria-current={active ? 'page' : undefined}>
      <Icon name={p.icon} size={19} /> <span>{p.label}</span>
      {badge > 0 && <span className="side-badge" aria-label={`${badge} new`}>{badge > 99 ? '99+' : badge}</span>}
    </a>
  )
}

function useOutside(open, close) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) close() }
    const onKey = (e) => { if (e.key === 'Escape') close() }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open, close])
  return ref
}

// Bell: today's pick-ups and returns, tomorrow's pick-ups
function Notifications({ token, go, reqs }) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const close = useCallback(() => setOpen(false), [])
  const ref = useOutside(open, close)

  useEffect(() => {
    api.stats(token, 7).then((s) => {
      setItems([
        ...s.today.pickups.map((b) => ({ b, text: 'Pick-up today' })),
        ...s.today.returns.map((b) => ({ b, text: 'Return today' })),
        ...s.today.tomorrow.map((b) => ({ b, text: 'Pick-up tomorrow' })),
      ])
    }).catch(() => {})
  }, [token])

  return (
    <div className="dd" ref={ref}>
      <button className="bell" onClick={() => setOpen(!open)} aria-label={`Notifications${items.length + reqs.pending ? ` (${items.length + reqs.pending})` : ''}`} aria-expanded={open}>
        <Icon name="bell" size={20} />
        {reqs.pending > 0 ? <span className="bell-count">{reqs.pending > 9 ? '9+' : reqs.pending}</span> : items.length > 0 && <span className="bell-dot" />}
      </button>
      {open && (
        <div className="dd-menu dd-wide">
          {reqs.pending > 0 && (
            <>
              <p className="dd-title">Waiting for confirmation ({reqs.pending})</p>
              {reqs.latest.map((b) => (
                <button key={b.id} className="dd-note is-enq" onClick={() => { close(); go('bookings', 'pending') }}>
                  <span className="dd-note-top"><strong>{b.customerName}</strong><em>{timeAgo(b.createdAt)}</em></span>
                  <span className="dd-note-sub">{b.vehicleName || 'Any vehicle'} · {fmtDay(b.startDate)} – {fmtDay(b.endDate)}</span>
                </button>
              ))}
              <button className="dd-all" onClick={() => { close(); go('bookings', 'pending') }}>Review booking requests <Icon name="right" size={15} /></button>
            </>
          )}
          <p className="dd-title">Today &amp; tomorrow</p>
          {items.length === 0 && <p className="dd-empty">No pick-ups or returns today or tomorrow.</p>}
          {items.map(({ b, text }) => (
            <button key={b.id + text} className="dd-note" onClick={() => { close(); go('bookings') }}>
              <span className="dd-note-top"><strong>{b.customerName}</strong><em>{text}</em></span>
              <span className="dd-note-sub">{b.vehicleName || 'Vehicle'} · {fmtDay(b.startDate)} – {fmtDay(b.endDate)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function ProfileMenu({ email, go, onLogout }) {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const ref = useOutside(open, close)
  const letter = (email || 'A').trim()[0].toUpperCase()
  return (
    <div className="dd" ref={ref}>
      <button className="profile" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="avatar">{letter}</span>
        <span className="profile-name">Admin</span>
        <Icon name="chevron" size={18} />
      </button>
      {open && (
        <div className="dd-menu">
          {email && <p className="dd-email">{email}</p>}
          <button className="dd-item" onClick={() => { close(); go('settings') }}><Icon name="settings" size={18} /> Settings</button>
          <a className="dd-item" href="/" target="_blank" rel="noreferrer"><Icon name="external" size={18} /> View website</a>
          <button className="dd-item danger" onClick={() => onLogout('')}><Icon name="logout" size={18} /> Log out</button>
        </div>
      )}
    </div>
  )
}
