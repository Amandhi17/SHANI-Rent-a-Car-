import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { api } from '../../api.js'
import { BUSINESS } from '../../config.js'
import { PageHead } from '../ui.jsx'

export default function SettingsPage({ token, notify, onError }) {
  const [f, setF] = useState({ current: '', next: '', again: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (f.next.length < 8) return setError('The new password must have at least 8 characters.')
    if (f.next !== f.again) return setError('The two new passwords are not the same.')
    setBusy(true)
    try {
      await api.changePassword(f.current, f.next, token)
      setF({ current: '', next: '', again: '' })
      notify('Password changed. Use the new password next time you log in.')
    } catch (err) {
      if (err.status === 401) onError(err)
      else setError(err.message)
    } finally { setBusy(false) }
  }

  return (
    <div>
      <PageHead kicker="Account" title="Settings" subtitle="Your password and business details." />
      <div className="dash-grid">
        <section className="card">
          <div className="card-head"><h3><span className="card-ico"><Icon name="lock" size={18} /></span>Change password</h3></div>
          <form className="set-form" onSubmit={submit} noValidate>
            <label className="adm-field"><span>Current password</span><input type="password" value={f.current} onChange={set('current')} autoComplete="current-password" /></label>
            <label className="adm-field"><span>New password</span><input type="password" value={f.next} onChange={set('next')} autoComplete="new-password" /></label>
            <label className="adm-field"><span>Type the new password again</span><input type="password" value={f.again} onChange={set('again')} autoComplete="new-password" /></label>
            <p className="adm-muted">Use at least 8 characters. Mixing words and numbers makes it stronger.</p>
            {error && <p className="adm-alert is-error" role="alert">{error}</p>}
            <button className="adm-btn adm-btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
          </form>
        </section>

        <section className="card">
          <div className="card-head"><h3><span className="card-ico"><Icon name="home" size={18} /></span>Business details on the website</h3></div>
          <dl className="info-list">
            <div><dt><Icon name="whatsapp" size={18} /> WhatsApp</dt><dd>{BUSINESS.phoneDisplay}</dd></div>
            <div><dt><Icon name="mail" size={18} /> Email</dt><dd>{BUSINESS.email}</dd></div>
            <div><dt><Icon name="pin" size={18} /> Address</dt><dd>{BUSINESS.address}</dd></div>
            <div><dt><Icon name="facebook" size={18} /> Facebook</dt><dd>{BUSINESS.facebook ? 'Connected' : 'Not added'}</dd></div>
          </dl>
          <p className="adm-muted">To change these details, please contact your website developer.</p>
        </section>
      </div>
    </div>
  )
}
