import { collection, getDocs, addDoc, query, orderBy, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import { CACHE_KEYS, assertOnlineForWrite, fetchWithLocalCache, readLocalCache, writeLocalCache } from './localCache'

const col = collection(db, 'notifications')

function serializeDate(value) {
  if (!value) return null
  if (typeof value === 'string') return value
  if (typeof value.toDate === 'function') return value.toDate().toISOString()
  if (typeof value.seconds === 'number') return new Date(value.seconds * 1000).toISOString()
  return null
}

export function getCachedNotificationsSync() {
  return readLocalCache(CACHE_KEYS.notifications, null)
}

export async function fetchNotifications() {
  return fetchWithLocalCache(
    CACHE_KEYS.notifications,
    async () => {
      const q = query(col, orderBy('date', 'desc'))
      const snap = await getDocs(q)
      return snap.docs.map(d => {
        const data = d.data()
        return { id: d.id, ...data, date: serializeDate(data.date) }
      })
    },
    { emptyFallback: [] }
  )
}

export async function addNotification({ title, message, author, targetDate, authId }) {
  assertOnlineForWrite()
  const payload = {
    title,
    message,
    author: author || 'Admin',
    date: serverTimestamp(),
    targetDate: targetDate || null,
    authId: authId || ''
  }
  const ref = await addDoc(col, payload)
  const cached = readLocalCache(CACHE_KEYS.notifications, [])
  if (Array.isArray(cached)) {
    writeLocalCache(CACHE_KEYS.notifications, [
      { id: ref.id, ...payload, date: new Date().toISOString() },
      ...cached,
    ])
  }
  return ref.id
}
