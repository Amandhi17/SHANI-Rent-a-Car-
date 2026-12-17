import React, { Suspense, lazy } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// The admin panel lives at /admin and is loaded only when someone opens it
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'))
const isAdmin = /\/admin\/?$/.test(window.location.pathname)
if (isAdmin) {
  // Keep the admin panel out of search results
  document.title = 'Admin | Shani Rent A Car And Tours'
  const robots = document.querySelector('meta[name="robots"]') || document.head.appendChild(document.createElement('meta'))
  robots.setAttribute('name', 'robots')
  robots.setAttribute('content', 'noindex, nofollow')
  document.getElementById('root').innerHTML = '' // the pre-rendered home page is not needed here
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isAdmin ? (
      <Suspense fallback={<div className="admin-loading">Loading admin…</div>}>
        <AdminApp />
      </Suspense>
    ) : (
      <App />
    )}
  </React.StrictMode>
)
