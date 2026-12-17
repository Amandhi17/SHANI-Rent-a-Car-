import { useCallback, useEffect, useState } from 'react'
import { API_URL, api } from '../api.js'
import Login from './Login.jsx'
import Shell from './Shell.jsx'
import './admin.css'

const KEY = 'shani_admin_token'

// "Remember me" keeps the login in localStorage; otherwise it lasts until the browser is closed
function readToken() {
  try { return localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || '' } catch { return '' }
}
function saveToken(t, remember = true) {
  try {
    localStorage.removeItem(KEY)
    sessionStorage.removeItem(KEY)
    if (t) (remember ? localStorage : sessionStorage).setItem(KEY, t)
  } catch { /* storage not available */ }
}

export default function AdminApp() {
  const [token, setToken] = useState(readToken)
  const [email, setEmail] = useState('')
  const [checking, setChecking] = useState(!!readToken())
  const [notice, setNotice] = useState('')

  useEffect(() => { document.title = 'Admin · Shani Rent A Car' }, [])

  // Check a saved login is still valid
  useEffect(() => {
    if (!token || !checking) return
    api.me(token)
      .then((r) => setEmail(r.email))
      .catch(() => logout('Your session has expired. Please log in again.'))
      .finally(() => setChecking(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const login = (t, mail, remember) => { saveToken(t, remember); setToken(t); setEmail(mail); setNotice('') }
  const logout = useCallback((msg = '') => { saveToken(''); setToken(''); setEmail(''); setNotice(msg); window.location.hash = '' }, [])

  if (!API_URL) {
    return (
      <div className="adm-center">
        <div className="adm-card adm-setup">
          <h1>Admin panel not connected</h1>
          <p>Add the API address to the website’s <code>.env</code> file and restart <code>npm run dev</code>:</p>
          <pre>VITE_API_URL=http://localhost:5000</pre>
          <p>See README.md → “Admin panel setup”.</p>
        </div>
      </div>
    )
  }
  if (checking) return <div className="admin-loading">Loading admin…</div>
  if (!token) return <Login onLogin={login} notice={notice} />
  return <Shell token={token} email={email} onLogout={logout} />
}
