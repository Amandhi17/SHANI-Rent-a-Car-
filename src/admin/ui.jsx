// Small shared pieces for the admin pages
import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'

export const STATUSES = ['Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled']
export const ACTIVE = ['Confirmed', 'In Progress']

export const money = (n) => `LKR ${Math.round(n || 0).toLocaleString('en-LK')}`
export const shortMoney = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n))
export const fmtDay = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: '2-digit', timeZone: 'UTC' })
export const fmtFull = (d) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
export const toInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '')
export const todayInput = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date())
export const daysBetween = (a, b) => Math.max(1, Math.round((new Date(b) - new Date(a)) / 86400000))
export const daysText = (a, b) => { const n = daysBetween(a, b); return `${n} ${n === 1 ? 'day' : 'days'}` }

export function timeAgo(d) {
  const s = Math.max(0, (Date.now() - new Date(d)) / 1000)
  if (s < 60) return 'Just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 7 * 86400) { const n = Math.floor(s / 86400); return n === 1 ? 'Yesterday' : `${n} days ago` }
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'Asia/Colombo' })
}

/** WhatsApp link for a Sri Lankan number written like 0771234567 or +94 77 123 4567 */
export function waUrl(phone, text = '') {
  let d = String(phone || '').replace(/\D/g, '')
  if (!d) return ''
  if (d.startsWith('0')) d = '94' + d.slice(1)
  else if (d.length === 9) d = '94' + d
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}

export function StatusBadge({ status }) {
  const cls = { Pending: 'st-pending', Confirmed: 'st-confirmed', 'In Progress': 'st-progress', Completed: 'st-done', Cancelled: 'st-cancel' }[status] || ''
  return <span className={`st ${cls}`}>{status}</span>
}

// "Download PDF" button — the PDF code is only loaded when it is clicked
export function PdfButton({ make, disabled, label = 'Download PDF' }) {
  const [state, setState] = useState('')
  const click = async () => {
    setState('busy')
    try {
      const pdf = await import('./pdf.js')
      await make(pdf)
      setState('')
    } catch (err) {
      console.error(err)
      setState('failed')
      setTimeout(() => setState(''), 4000)
    }
  }
  return (
    <button type="button" className={`adm-btn adm-btn-ghost pdf-btn${state === 'failed' ? ' is-failed' : ''}`} onClick={click} disabled={disabled || state === 'busy'} title="Download this list as a PDF report">
      <Icon name="download" size={18} /> {state === 'busy' ? 'Preparing PDF…' : state === 'failed' ? 'Could not create — try again' : label}
    </button>
  )
}

export function PageHead({ kicker, title, subtitle, children }) {
  return (
    <div className="pg-head">
      <div>
        {kicker && <p className="pg-kicker">{kicker}</p>}
        <h1>{title}</h1>
        {subtitle && <p className="pg-sub">{subtitle}</p>}
      </div>
      {children && <div className="pg-actions">{children}</div>}
    </div>
  )
}

export function Empty({ icon = 'info', title, text, action }) {
  return (
    <div className="empty">
      <span className="empty-icon"><Icon name={icon} size={28} /></span>
      <strong>{title}</strong>
      {text && <p>{text}</p>}
      {action}
    </div>
  )
}

export function Modal({ title, onClose, busy, children, footer, size = '' }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onClose])
  return (
    <div className="adm-modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose() }}>
      <div className={`adm-dialog ${size}`}>
        <div className="adm-dialog-head">
          <h2>{title}</h2>
          <button type="button" className="adm-icon" onClick={onClose} aria-label="Close" disabled={busy}><Icon name="close" size={20} /></button>
        </div>
        {children}
        {footer && <div className="adm-dialog-actions">{footer}</div>}
      </div>
    </div>
  )
}

export function Confirm({ title, text, confirmLabel = 'Delete', busy, onConfirm, onCancel }) {
  return (
    <Modal title={title} onClose={onCancel} busy={busy} size="adm-confirm"
      footer={<>
        <button className="adm-btn adm-btn-ghost" onClick={onCancel} disabled={busy}>Cancel</button>
        <button className="adm-btn adm-btn-danger" onClick={onConfirm} disabled={busy}>{busy ? 'Please wait…' : confirmLabel}</button>
      </>}>
      <p className="adm-muted">{text}</p>
    </Modal>
  )
}

/** Little "?" help text shown under a page title or field */
export function Tip({ children }) {
  return <p className="tip"><Icon name="info" size={16} /> <span>{children}</span></p>
}
