import jwt from 'jsonwebtoken'

/** True when the request carries a valid admin token (used to show admin-only fields) */
export function isAdminRequest(req) {
  const header = req.headers.authorization || ''
  if (!header.startsWith('Bearer ')) return false
  try {
    jwt.verify(header.slice(7), process.env.JWT_SECRET)
    return true
  } catch {
    return false
  }
}

/** Allows the request only when it carries a valid admin token: "Authorization: Bearer <token>" */
export function requireAdmin(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return res.status(401).json({ message: 'Please log in again.' })
  try {
    req.admin = jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch {
    res.status(401).json({ message: 'Your session has expired. Please log in again.' })
  }
}
