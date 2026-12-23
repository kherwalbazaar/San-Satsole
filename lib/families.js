import { collection, doc, getDoc, getDocs, query, orderBy, setDoc, arrayUnion, updateDoc, increment, arrayRemove } from 'firebase/firestore'
import { db } from './firebase'
import {
  CACHE_KEYS,
  computeVillageStats,
  familyCacheKey,
  fetchWithLocalCache,
  readLocalCache,
  writeLocalCache,
} from './localCache'

const col = collection(db, 'families')

function syncFamilyCaches(list) {
  writeLocalCache(CACHE_KEYS.families, list)
  writeLocalCache(CACHE_KEYS.stats, computeVillageStats(list))
}

function updateCachedFamily(familyId, updater) {
  const cachedList = readLocalCache(CACHE_KEYS.families, null)
  if (Array.isArray(cachedList)) {
    const nextList = cachedList.map(f => (f.id === familyId ? updater(f) : f))
    syncFamilyCaches(nextList)
  }
  const single = readLocalCache(familyCacheKey(familyId), null)
  if (single) {
    writeLocalCache(familyCacheKey(familyId), updater(single))
  }
}

export async function fetchAllFamilies() {
  const list = await fetchWithLocalCache(
    CACHE_KEYS.families,
    async () => {
      const q = query(col, orderBy('headName'))
      const snap = await getDocs(q)
      return snap.docs.map(d => ({ id: d.id, ...d.data() }))
    },
    { emptyFallback: [] }
  )
  writeLocalCache(CACHE_KEYS.stats, computeVillageStats(list))
  return list
}

export async function fetchFamily(id) {
  if (!id) return null
  const listCached = readLocalCache(CACHE_KEYS.families, [])
  const fallbackFromList = Array.isArray(listCached) ? listCached.find(f => f.id === id) || null : null
  const cachedSingle = readLocalCache(familyCacheKey(id), null) || fallbackFromList

  const family = await fetchWithLocalCache(
    familyCacheKey(id),
    async () => {
      const snap = await getDoc(doc(db, 'families', id))
      if (!snap.exists()) return null
      return { id: snap.id, ...snap.data() }
    },
    { emptyFallback: cachedSingle, seedFallback: cachedSingle }
  )

  const resolved = family || cachedSingle
  if (resolved && Array.isArray(listCached)) {
    const exists = listCached.some(f => f.id === id)
    const nextList = exists
      ? listCached.map(f => (f.id === id ? resolved : f))
      : [...listCached, resolved].sort((a, b) => String(a.headName || '').localeCompare(String(b.headName || '')))
    syncFamilyCaches(nextList)
  }
  return resolved
}

export async function addFamily(data) {
  const ref = doc(col)
  await setDoc(ref, data)
  const newFamily = { id: ref.id, ...data }
  writeLocalCache(familyCacheKey(ref.id), newFamily)
  const cachedList = readLocalCache(CACHE_KEYS.families, [])
  if (Array.isArray(cachedList)) {
    const nextList = [...cachedList, newFamily].sort((a, b) =>
      String(a.headName || '').localeCompare(String(b.headName || ''))
    )
    syncFamilyCaches(nextList)
  }
  return ref.id
}

export async function addFamilyMember(familyId, member) {
  const ref = doc(db, 'families', familyId)
  const genderKey = member.gender === 'Male' ? 'male' : member.gender === 'Female' ? 'female' : 'third'
  await updateDoc(ref, {
    familyMembers: arrayUnion(member),
    'stats.members': increment(1),
    [`stats.${genderKey}`]: increment(1)
  })
  updateCachedFamily(familyId, f => ({
    ...f,
    familyMembers: [...(f.familyMembers || []), member],
    stats: {
      ...(f.stats || {}),
      members: (f.stats?.members || 0) + 1,
      [genderKey]: (f.stats?.[genderKey] || 0) + 1,
    }
  }))
}

export async function updateFamilyMember(familyId, oldMember, newMember) {
  const ref = doc(db, 'families', familyId)
  const snap = await getDoc(ref)
  const members = snap.data().familyMembers || []
  const index = members.findIndex(m => m.name === oldMember.name && m.role === oldMember.role)
  if (index === -1) return
  members[index] = newMember
  const oldKey = oldMember.gender === 'Male' ? 'male' : oldMember.gender === 'Female' ? 'female' : 'third'
  const newKey = newMember.gender === 'Male' ? 'male' : newMember.gender === 'Female' ? 'female' : 'third'
  const payload = {
    familyMembers: members,
    [`stats.${oldKey}`]: increment(-1),
    [`stats.${newKey}`]: increment(1)
  }
  if (oldMember.role === 'Head' && newMember.name) {
    payload.headName = newMember.name
    payload.head = newMember.name
  }
  if (oldMember.role === 'Head' && newMember.mobile !== undefined) {
    payload.mobile = newMember.mobile
  }
  if (oldMember.role === 'Head' && newMember.religion !== undefined) {
    payload.religion = newMember.religion
  }
  if (oldMember.role === 'Head' && newMember.serialNo !== undefined) {
    payload.serialNo = newMember.serialNo
  }
  await updateDoc(ref, payload)
  updateCachedFamily(familyId, f => {
    const nextStats = { ...(f.stats || {}) }
    if (oldKey !== newKey) {
      nextStats[oldKey] = Math.max(0, (nextStats[oldKey] || 0) - 1)
      nextStats[newKey] = (nextStats[newKey] || 0) + 1
    }
    return {
      ...f,
      familyMembers: members,
      stats: nextStats,
      headName: oldMember.role === 'Head' && newMember.name ? newMember.name : f.headName,
      head: oldMember.role === 'Head' && newMember.name ? newMember.name : f.head,
      mobile: oldMember.role === 'Head' && newMember.mobile !== undefined ? newMember.mobile : f.mobile,
      religion: oldMember.role === 'Head' && newMember.religion !== undefined ? newMember.religion : f.religion,
      serialNo: oldMember.role === 'Head' && newMember.serialNo !== undefined ? newMember.serialNo : f.serialNo,
    }
  })
}

export async function updateFamilyDetails(familyId, { headName, mobile, houseNo, serialNo, religion, address, tags }) {
  const ref = doc(db, 'families', familyId)
  const snap = await getDoc(ref)
  if (!snap.exists()) return
  const data = snap.data()
  const members = [...(data.familyMembers || [])]
  const headIdx = members.findIndex(m => m.role === 'Head')
  if (headIdx !== -1 && (headName || mobile !== undefined || religion !== undefined || serialNo !== undefined)) {
    members[headIdx] = {
      ...members[headIdx],
      ...(headName ? {
        name: headName,
        initials: headName.split(/\s+/).filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase(),
      } : {}),
      ...(mobile !== undefined ? { mobile } : {}),
      ...(religion !== undefined ? { religion } : {}),
      ...(serialNo !== undefined ? { serialNo } : {}),
    }
  }
  const cleanHouseNo = houseNo !== undefined ? houseNo : (data.houseNo || '')
  const cleanSerialNo = serialNo !== undefined ? serialNo : (data.serialNo || '')
  const cleanReligion = religion !== undefined ? religion : (data.religion || '')
  await updateDoc(ref, {
    headName,
    head: headName,
    mobile,
    houseNo: cleanHouseNo,
    serialNo: cleanSerialNo,
    religion: cleanReligion,
    address,
    tags,
    familyMembers: members
  })
  updateCachedFamily(familyId, f => ({
    ...f,
    headName,
    head: headName,
    mobile,
    houseNo: cleanHouseNo,
    serialNo: cleanSerialNo,
    religion: cleanReligion,
    address,
    tags,
    familyMembers: members,
  }))
}

export async function deleteFamilyMember(familyId, member) {
  const ref = doc(db, 'families', familyId)
  const genderKey = member.gender === 'Male' ? 'male' : member.gender === 'Female' ? 'female' : 'third'
  await updateDoc(ref, {
    familyMembers: arrayRemove(member),
    'stats.members': increment(-1),
    [`stats.${genderKey}`]: increment(-1)
  })
  updateCachedFamily(familyId, f => ({
    ...f,
    familyMembers: (f.familyMembers || []).filter(m => !(m.name === member.name && m.role === member.role)),
    stats: {
      ...(f.stats || {}),
      members: Math.max(0, (f.stats?.members || 1) - 1),
      [genderKey]: Math.max(0, (f.stats?.[genderKey] || 1) - 1),
    }
  }))
}
