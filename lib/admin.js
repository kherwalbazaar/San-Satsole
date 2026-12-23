import { useState, useEffect } from 'react'

/** Shared admin password for the village dashboard (client-side gate). */
export const ADMIN_PASSWORD = '54557735'
const ADMIN_SESSION_KEY = 'san-satsole:admin-unlocked'
export const ADMIN_LOCK_EVENT = 'san-satsole:admin-lock'

export function isAdminPassword(value) {
  return typeof value === 'string' && value.trim() === ADMIN_PASSWORD
}

export function isAdminUnlocked() {
  if (typeof window === 'undefined') return false
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1'
  } catch {
    return false
  }
}

export function setAdminUnlocked(unlocked) {
  if (typeof window === 'undefined') return
  try {
    if (unlocked) {
      sessionStorage.setItem(ADMIN_SESSION_KEY, '1')
    } else {
      sessionStorage.removeItem(ADMIN_SESSION_KEY)
    }
  } catch {}
}

export function lockAdminSession() {
  setAdminUnlocked(false)
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(ADMIN_LOCK_EVENT))
  }
}

export function useAdminUnlocked() {
  const [unlocked, setUnlocked] = useState(false)

  useEffect(() => {
    setUnlocked(isAdminUnlocked())
    const onLock = () => setUnlocked(false)
    window.addEventListener(ADMIN_LOCK_EVENT, onLock)
    return () => window.removeEventListener(ADMIN_LOCK_EVENT, onLock)
  }, [])

  return unlocked
}
