import { collection, doc, getDoc, getDocs, addDoc, setDoc, updateDoc, deleteDoc, query, orderBy } from 'firebase/firestore'
import { db } from './firebase'
import { CACHE_KEYS, assertOnlineForWrite, fetchWithLocalCache, readLocalCache, writeLocalCache } from './localCache'
import { getInitials } from './adminCatalog'

const col = collection(db, 'leaders')

export const DEFAULT_LEADERS = [
  { id: 'default-1', initials: 'SM', name: 'Sitaram Murmu', role: 'Sarpanch', phone: '', colorKey: 'emerald', order: 1 },
  { id: 'default-2', initials: 'RS', name: 'Ramesh Soren', role: 'Naib Sarpanch', phone: '', colorKey: 'blue', order: 2 },
  { id: 'default-3', initials: 'ST', name: 'Sunita Tudu', role: 'Ward Member', phone: '', colorKey: 'purple', order: 3 },
  { id: 'default-4', initials: 'AH', name: 'Anita Hansda', role: 'ASHA Worker', phone: '', colorKey: 'pink', order: 4 },
  { id: 'default-5', initials: 'PK', name: 'Prakash Kisku', role: 'Headmaster', phone: '', colorKey: 'amber', order: 5 },
]

function sortLeaders(list) {
  return [...list].sort((a, b) => {
    const ao = typeof a.order === 'number' ? a.order : Number.MAX_SAFE_INTEGER
    const bo = typeof b.order === 'number' ? b.order : Number.MAX_SAFE_INTEGER
    if (ao !== bo) return ao - bo
    return String(a.name || '').localeCompare(String(b.name || ''))
  })
}

async function ensureSeededInFirestore() {
  const snap = await getDocs(col)
  if (!snap.empty) return false
  for (const leader of DEFAULT_LEADERS) {
    const { id, ...data } = leader
    await setDoc(doc(db, 'leaders', id), data)
  }
  return true
}

export function getCachedLeadersSync() {
  const cached = readLocalCache(CACHE_KEYS.leaders, null)
  return Array.isArray(cached) && cached.length > 0 ? sortLeaders(cached) : null
}

export async function fetchAllLeaders() {
  const cached = readLocalCache(CACHE_KEYS.leaders, null)
  const list = await fetchWithLocalCache(
    CACHE_KEYS.leaders,
    async () => {
      const q = query(col, orderBy('order'))
      const snap = await getDocs(q)
      if (snap.empty) return DEFAULT_LEADERS
      return sortLeaders(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    },
    { emptyFallback: cached || DEFAULT_LEADERS }
  )
  return Array.isArray(list) && list.length > 0 ? sortLeaders(list) : DEFAULT_LEADERS
}

export async function fetchLeader(id) {
  if (!id) return null
  const listCached = readLocalCache(CACHE_KEYS.leaders, DEFAULT_LEADERS)
  const fallback = (Array.isArray(listCached) ? listCached : DEFAULT_LEADERS).find(l => l.id === id) || null

  const leader = await fetchWithLocalCache(
    `san-satsole:cache:leader:${id}`,
    async () => {
      const snap = await getDoc(doc(db, 'leaders', id))
      if (!snap.exists()) return fallback
      return { id: snap.id, ...snap.data() }
    },
    { emptyFallback: fallback, seedFallback: fallback }
  )
  return leader || fallback
}

export async function addLeader({ name, role, phone = '', colorKey = 'emerald' }) {
  assertOnlineForWrite()
  await ensureSeededInFirestore()
  const rawExisting = readLocalCache(CACHE_KEYS.leaders, DEFAULT_LEADERS)
  const existing = Array.isArray(rawExisting) ? rawExisting : DEFAULT_LEADERS
  const maxOrder = existing.reduce((m, l) => Math.max(m, typeof l.order === 'number' ? l.order : 0), 0)
  const payload = {
    name: name.trim(),
    initials: getInitials(name),
    role: role.trim(),
    phone: phone.trim(),
    colorKey,
    order: maxOrder + 1,
  }
  const ref = await addDoc(col, payload)
  const created = { id: ref.id, ...payload }
  const next = sortLeaders([...(Array.isArray(existing) ? existing : []), created])
  writeLocalCache(CACHE_KEYS.leaders, next)
  writeLocalCache(`san-satsole:cache:leader:${ref.id}`, created)
  return ref.id
}

export async function updateLeader(id, { name, role, phone = '', colorKey = 'emerald' }) {
  assertOnlineForWrite()
  await ensureSeededInFirestore()
  const payload = {
    name: name.trim(),
    initials: getInitials(name),
    role: role.trim(),
    phone: phone.trim(),
    colorKey,
  }
  await updateDoc(doc(db, 'leaders', id), payload)
  const cached = readLocalCache(CACHE_KEYS.leaders, DEFAULT_LEADERS)
  if (Array.isArray(cached)) {
    const next = cached.map(l => (l.id === id ? { ...l, ...payload } : l))
    writeLocalCache(CACHE_KEYS.leaders, sortLeaders(next))
  }
  const single = readLocalCache(`san-satsole:cache:leader:${id}`, null)
  if (single) {
    writeLocalCache(`san-satsole:cache:leader:${id}`, { ...single, ...payload })
  }
}

export async function deleteLeader(id) {
  assertOnlineForWrite()
  await ensureSeededInFirestore()
  await deleteDoc(doc(db, 'leaders', id))
  const cached = readLocalCache(CACHE_KEYS.leaders, DEFAULT_LEADERS)
  if (Array.isArray(cached)) {
    const next = cached.filter(l => l.id !== id)
    writeLocalCache(CACHE_KEYS.leaders, next)
  }
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(`san-satsole:cache:leader:${id}`)
    } catch {}
  }
}
