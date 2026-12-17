import { useCallback, useEffect, useRef, useState } from 'react'
import { API_URL, api } from './api.js'

const CACHE_KEY = 'shani:fleet:v1'
// Wait a little longer after each failed try (ms); after the last one it keeps trying every 15 s
const RETRY_DELAYS = [1500, 3000, 5000, 8000, 12000]

function readCache() {
  try {
    const list = JSON.parse(localStorage.getItem(CACHE_KEY))
    return Array.isArray(list) && list.length ? list : null
  } catch {
    return null
  }
}

function writeCache(list) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(list)) } catch { /* storage full or blocked */ }
}

/**
 * Loads the fleet from the API (managed in the admin panel).
 * Only real vehicles are ever shown:
 *  • a returning visitor sees the last loaded list straight away while it refreshes,
 *  • a first-time visitor sees loading cards until the server answers,
 *  • if the server is slow to start, it keeps retrying on its own and shows a "Try again" message.
 * The list also refreshes when the visitor comes back to the tab, so "booked" badges stay current.
 */
export function useVehicles() {
  const [vehicles, setVehicles] = useState(() => (API_URL ? readCache() : []))
  const [failed, setFailed] = useState(false)
  const timer = useRef(null)
  const tries = useRef(0)
  const alive = useRef(true)

  const load = useCallback(() => {
    if (!API_URL) return
    clearTimeout(timer.current)
    api.vehicles()
      .then((list) => {
        if (!alive.current) return
        tries.current = 0
        setFailed(false)
        setVehicles(list)
        writeCache(list)
      })
      .catch(() => {
        if (!alive.current) return
        const wait = RETRY_DELAYS[tries.current] ?? 15000
        tries.current += 1
        if (tries.current >= 3) setFailed(true)
        timer.current = setTimeout(load, wait)
      })
  }, [])

  useEffect(() => {
    alive.current = true
    load()
    const onShow = () => { if (document.visibilityState === 'visible') load() }
    document.addEventListener('visibilitychange', onShow)
    return () => {
      alive.current = false
      clearTimeout(timer.current)
      document.removeEventListener('visibilitychange', onShow)
    }
  }, [load])

  const retry = useCallback(() => { tries.current = 0; setFailed(false); load() }, [load])

  return {
    vehicles: vehicles || [],
    loading: vehicles === null,
    failed: vehicles === null && failed,
    retry,
  }
}
