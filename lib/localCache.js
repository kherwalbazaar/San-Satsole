import { useState, useEffect } from 'react'

export const CACHE_KEYS = {
  families: 'san-satsole:cache:families',
  notifications: 'san-satsole:cache:notifications',
  stats: 'san-satsole:cache:stats',
  voters: 'san-satsole:cache:voters',
  leaders: 'san-satsole:cache:leaders',
}

export function familyCacheKey(id) {
  return `san-satsole:cache:family:${id}`
}

export function isBrowserOffline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false
}

export function assertOnlineForWrite() {
  if (isBrowserOffline()) {
    throw new Error('Internet connection is required to add, edit, or delete data. Please connect to the internet and try again.')
  }
}

export function useOnlineStatus() {
  const [online, setOnline] = useState(true)

  useEffect(() => {
    setOnline(typeof navigator === 'undefined' ? true : navigator.onLine !== false)
    const onOnline = () => setOnline(true)
    const onOffline = () => setOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  return online
}

export function readLocalCache(key, fallback = null) {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function writeLocalCache(key, value) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

export async function fetchWithLocalCache(key, fetcher, { timeoutMs = 2500, emptyFallback = null, seedFallback = null } = {}) {
  const stored = readLocalCache(key, null)
  const cached = stored !== null ? stored : seedFallback
  const hasCache = cached !== null

  if (isBrowserOffline()) {
    return hasCache ? cached : emptyFallback
  }

  try {
    const fresh = hasCache
      ? await Promise.race([
          fetcher(),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Network timeout')), timeoutMs)),
        ])
      : await fetcher()
    writeLocalCache(key, fresh)
    return fresh
  } catch (err) {
    if (hasCache) return cached
    throw err
  }
}

function memberAge(member) {
  if (member?.dob) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(member.dob).trim())
    if (match) {
      const now = new Date()
      let age = now.getFullYear() - Number(match[1])
      const mDiff = (now.getMonth() + 1) - Number(match[2])
      if (mDiff < 0 || (mDiff === 0 && now.getDate() < Number(match[3]))) age--
      return Math.max(0, age)
    }
    const diff = Date.now() - new Date(member.dob).getTime()
    if (Number.isFinite(diff)) return Math.max(0, Math.floor(diff / 31557600000))
  }
  return typeof member?.age === 'number' ? member.age : Number(member?.age) || 0
}

export function computeVillageStats(families) {
  let population = 0
  let voters = 0
  let students = 0
  let employees = 0
  let male = 0
  let female = 0

  for (const f of families || []) {
    population += f.stats?.members || 0
    male += f.stats?.male || 0
    female += f.stats?.female || 0
    const members = f.familyMembers || []
    for (const m of members) {
      if (memberAge(m) >= 18) voters++
      const occ = (m.occupation || '').toLowerCase()
      if (occ.includes('student')) students++
      if (occ && !occ.includes('student') && !occ.includes('housewife') && !occ.includes('retired')) employees++
    }
  }

  return {
    population,
    families: (families || []).length,
    voters,
    students,
    employees,
    male,
    female,
  }
}
