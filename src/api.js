// Talks to the backend in /server.
// • While developing (npm run dev) it uses http://localhost:5000 automatically.
// • For the live website, set VITE_API_URL (e.g. in Vercel/Netlify settings) to the hosted server address.
const DEV_DEFAULT = import.meta.env.DEV ? 'http://localhost:5000' : ''
export const API_URL = (import.meta.env.VITE_API_URL || DEV_DEFAULT).replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

async function request(path, { method = 'GET', token, json, form } = {}) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (json) headers['Content-Type'] = 'application/json'

  let res
  try {
    res = await fetch(API_URL + path, { method, headers, body: json ? JSON.stringify(json) : form })
  } catch {
    throw new ApiError('Cannot reach the server. Check that the API is running.', 0)
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(data.message || 'Something went wrong.', res.status)
  return data
}

export const api = {
  vehicles: (token) => request('/api/vehicles', { token }),
  login: (email, password) => request('/api/auth/login', { method: 'POST', json: { email, password } }),
  me: (token) => request('/api/auth/me', { token }),
  createVehicle: (form, token) => request('/api/vehicles', { method: 'POST', form, token }),
  updateVehicle: (id, form, token) => request(`/api/vehicles/${id}`, { method: 'PUT', form, token }),
  deleteVehicle: (id, token) => request(`/api/vehicles/${id}`, { method: 'DELETE', token }),

  bookings: (token, { status = '', q = '' } = {}) =>
    request(`/api/bookings?status=${encodeURIComponent(status)}&q=${encodeURIComponent(q)}`, { token }),
  createBooking: (data, token) => request('/api/bookings', { method: 'POST', json: data, token }),
  updateBooking: (id, data, token) => request(`/api/bookings/${id}`, { method: 'PUT', json: data, token }),
  bookingSummary: (token) => request('/api/bookings/summary', { token }),
  bookingAction: (id, action, token) => request(`/api/bookings/${id}/${action}`, { method: 'POST', token }),
  deleteBooking: (id, token) => request(`/api/bookings/${id}`, { method: 'DELETE', token }),

  stats: (token, days = 30) => request(`/api/admin/stats?days=${days}`, { token }),
  customers: (token) => request('/api/admin/customers', { token }),
  changePassword: (currentPassword, newPassword, token) =>
    request('/api/auth/password', { method: 'PUT', json: { currentPassword, newPassword }, token }),
}
