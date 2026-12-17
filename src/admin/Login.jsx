import { useState } from 'react'
import Icon from '../components/Icon.jsx'
import { api } from '../api.js'

const FEATURES = [
  { icon: 'car', label: 'Vehicles' },
  { icon: 'image', label: 'Photos' },
  { icon: 'calendarCheck', label: 'Availability' },
  { icon: 'layers', label: 'Pricing' },
]

export default function Login({ onLogin, notice }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [forgot, setForgot] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!email || !password) return setError('Please enter your email and password.')
    setBusy(true)
    try {
      const r = await api.login(email, password)
      onLogin(r.token, r.email, remember)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <div className="auth-stage">
            {/* Drawn hills behind; sharp scenery photo on the left fades into them */}
      <svg className="auth-panel" viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
        <path d="M0 600 C 300 540, 560 580, 820 560 C 1040 543, 1180 470, 1400 470 C 1500 470, 1560 482, 1600 490 L1600 900 L0 900 Z" fill="#2E5E45" opacity=".55" />
        <path d="M0 700 C 300 650, 620 690, 900 670 C 1140 652, 1300 610, 1600 630 L1600 900 L0 900 Z" fill="#244C37" opacity=".85" />
        <path d="M0 790 C 400 760, 760 790, 1100 762 C 1300 746, 1460 744, 1600 750 L1600 900 L0 900 Z" fill="#1A3D2B" />
        <path d="M700 784 C 860 780, 980 772, 1100 762 C 1300 746, 1460 744, 1600 750" fill="none" stroke="#D6C7A4" strokeWidth="1.5" opacity=".3" />
      </svg>
      <img className="auth-bg" src="/login-photo.webp" alt="" width="910" height="941" aria-hidden="true" />

      <section className="auth-side">
        <img className="auth-logo" src="/logo-transparent.webp" alt="Shani Rent A Car And Tours" width="702" height="353" />
        <p className="auth-kicker">Admin Portal</p>
        <h1>Manage Your{" "}<br />Rental Business</h1>
        <p className="auth-lead">Control your fleet, photos, availability and pricing all in one place.</p>
        <ul className="auth-tiles">
          {FEATURES.map((f) => (
            <li key={f.label}><Icon name={f.icon} size={26} /><span>{f.label}</span></li>
          ))}
        </ul>
      </section>

      <main className="auth-main">
        <form className="auth-card" onSubmit={submit} noValidate>
          <svg className="auth-curve tr" viewBox="0 0 250 175" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 0 C 110 4 205 52 250 175 L250 0 Z" fill="#256B3E" />
            <path d="M40 0 C 140 8 220 60 250 150 L250 0 Z" fill="#2F7A47" />
            <path d="M0 0 C 110 4 205 52 250 175" fill="none" stroke="#D9C27E" strokeWidth="3" />
          </svg>
          <svg className="auth-curve bl" viewBox="0 0 230 95" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 0 C 40 52 120 86 230 95 L0 95 Z" fill="#256B3E" />
            <path d="M0 22 C 50 66 130 90 200 95 L0 95 Z" fill="#2F7A47" />
            <path d="M0 0 C 40 52 120 86 230 95" fill="none" stroke="#D9C27E" strokeWidth="3" />
          </svg>

          <span className="auth-badge"><Icon name="userShield" size={34} /></span>
          <h2>Admin Login</h2>
          <p className="auth-sub">Sign in to access the admin dashboard</p>

          {notice && !error && <p className="adm-alert">{notice}</p>}
          {error && <p className="adm-alert is-error" role="alert">{error}</p>}

          <label className="auth-input">
            <span className="sr-only">Email</span>
            <Icon name="mail" size={20} />
            <input type="email" placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" autoFocus />
          </label>
          <label className="auth-input">
            <span className="sr-only">Password</span>
            <Icon name="lock" size={20} />
            <input type={show ? 'text' : 'password'} placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            <button type="button" className="auth-eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
              <Icon name={show ? 'eyeOff' : 'eye'} size={20} />
            </button>
          </label>

          <div className="auth-row">
            <label className="auth-remember">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember me
            </label>
            <button type="button" className="auth-forgot" onClick={() => setForgot(!forgot)} aria-expanded={forgot}>Forgot password?</button>
          </div>
          {forgot && (
            <p className="auth-help">For security, passwords are reset by your website developer. Contact them and they can set a new password for you.</p>
          )}

          <button className="auth-submit" disabled={busy}>
            {busy ? 'Signing in…' : <>Sign In <Icon name="arrow" size={20} /></>}
          </button>
          <a className="auth-back" href="/"><Icon name="arrow" size={18} className="flip" /> Back to website</a>
        </form>
      </main>
      </div>
    </div>
  )
}
