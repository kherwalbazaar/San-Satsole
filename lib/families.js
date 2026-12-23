import { collection, doc, getDoc, getDocs, query, orderBy, setDoc, deleteDoc, arrayUnion, updateDoc, increment, arrayRemove } from 'firebase/firestore'
import { db } from './firebase'
import { ADMIN_PASSWORD } from './admin'
import {
  CACHE_KEYS,
  assertOnlineForWrite,
  computeVillageStats,
  familyCacheKey,
  fetchWithLocalCache,
  readLocalCache,
  writeLocalCache,
} from './localCache'

const col = collection(db, 'families')

export function syncFamilyCaches(list) {
  const safeList = Array.isArray(list) ? list : []
  writeLocalCache(CACHE_KEYS.families, safeList)
  writeLocalCache(CACHE_KEYS.stats, computeVillageStats(safeList))
  for (const fam of safeList) {
    if (fam && fam.id) {
      writeLocalCache(familyCacheKey(fam.id), fam)
    }
  }
}

export function getCachedFamiliesSync() {
  return readLocalCache(CACHE_KEYS.families, null)
}

export function getCachedFamilySync(id) {
  if (!id) return null
  const single = readLocalCache(familyCacheKey(id), null)
  if (single) return single
  const list = readLocalCache(CACHE_KEYS.families, null)
  return Array.isArray(list) ? list.find(f => f.id === id) || null : null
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
  syncFamilyCaches(list)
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
  assertOnlineForWrite()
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
  assertOnlineForWrite()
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
  assertOnlineForWrite()
  const ref = doc(db, 'families', familyId)
  const snap = await getDoc(ref)
  const members = snap.data().familyMembers || []
  const index = members.findIndex(m => m.name === oldMember.name && m.role === oldMember.role)
  if (index === -1) return
  const cleanMember = { ...newMember, unmapped: false }
  members[index] = cleanMember
  const oldKey = oldMember.gender === 'Male' ? 'male' : oldMember.gender === 'Female' ? 'female' : 'third'
  const newKey = cleanMember.gender === 'Male' ? 'male' : cleanMember.gender === 'Female' ? 'female' : 'third'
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
  assertOnlineForWrite()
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

export async function deleteFamily(familyId) {
  assertOnlineForWrite()
  if (!familyId) return
  await deleteDoc(doc(db, 'families', familyId))
  try {
    localStorage.removeItem(familyCacheKey(familyId))
  } catch {}
  const cachedList = readLocalCache(CACHE_KEYS.families, null)
  if (Array.isArray(cachedList)) {
    syncFamilyCaches(cachedList.filter(f => f.id !== familyId))
  }
}

export async function deleteFamilyMember(familyId, member, memberIndex = -1) {
  assertOnlineForWrite()
  const ref = doc(db, 'families', familyId)
  const snap = await getDoc(ref)
  if (!snap.exists()) return
  const data = snap.data()
  const members = [...(data.familyMembers || [])]
  let idx = Number.isInteger(memberIndex) && memberIndex >= 0 && memberIndex < members.length
    ? memberIndex
    : members.findIndex(m => m.name === member.name && m.role === member.role)
  if (idx === -1) return

  const [removed] = members.splice(idx, 1)
  const stats = buildFamilyStats(members)
  const payload = {
    familyMembers: members,
    stats,
  }
  if (removed?.role === 'Head') {
    payload.head = ''
    payload.hasHead = false
    if (members.length === 0) {
      payload.headName = data.headName || 'Imported (No Head)'
    }
  }
  await updateDoc(ref, payload)
  updateCachedFamily(familyId, f => ({
    ...f,
    ...payload,
  }))
}

function buildFamilyStats(members) {
  let male = 0
  let female = 0
  let third = 0
  let ageSum = 0
  let ageCount = 0
  for (const m of members) {
    if (m.gender === 'Male') male++
    else if (m.gender === 'Female') female++
    else if (m.gender) third++
    const age = Number(m.age)
    if (Number.isFinite(age) && age > 0) {
      ageSum += age
      ageCount++
    }
  }
  return {
    members: members.length,
    male,
    female,
    third,
    avgAge: ageCount > 0 ? Math.round(ageSum / ageCount) : 0,
  }
}

function findMatchingFamilyIndex(list, row) {
  const head = String(row.familyHead || '').trim().toLowerCase()
  const house = String(row.houseNo || '').trim().toLowerCase()
  if (head) {
    if (house) {
      const exact = list.findIndex(
        f => String(f.headName || '').trim().toLowerCase() === head &&
             String(f.houseNo || '').trim().toLowerCase() === house
      )
      if (exact !== -1) return exact
    }
    return list.findIndex(f => String(f.headName || '').trim().toLowerCase() === head)
  }
  if (house) {
    return list.findIndex(
      f => f.hasHead === false && String(f.houseNo || '').trim().toLowerCase() === house
    )
  }
  return list.findIndex(f => f.hasHead === false && !String(f.houseNo || '').trim())
}

function findMatchingMemberIndex(members, candidate) {
  const name = String(candidate.name || '').trim().toLowerCase()
  const aadhaar = String(candidate.aadhaar || '').trim()
  const epic = String(candidate.epicNo || '').trim().toUpperCase()
  return members.findIndex(m => {
    if (aadhaar && m.aadhaar && String(m.aadhaar).trim() === aadhaar) return true
    if (epic && m.epicNo && String(m.epicNo).trim().toUpperCase() === epic) return true
    return String(m.name || '').trim().toLowerCase() === name
  })
}

export async function importMembersFromExcelRows(rows, existingFamilies, { onDuplicate = 'update' } = {}) {
  assertOnlineForWrite()
  const working = (existingFamilies || []).map(f => ({
    ...f,
    familyMembers: Array.isArray(f.familyMembers) ? [...f.familyMembers] : [],
  }))
  const touchedExistingIds = new Set()
  const newFamilies = []
  let added = 0
  let updated = 0
  let skipped = 0

  for (const row of rows || []) {
    let fIdx = findMatchingFamilyIndex(working, row)
    let isNewFamily = false

    if (fIdx === -1) {
      isNewFamily = true
      const groupLabel = row.familyHead || (row.houseNo ? `House ${row.houseNo} (No Head)` : 'Imported (No Head)')
      const newFamily = {
        headName: groupLabel,
        head: '',
        hasHead: false,
        mobile: row.familyMobile || '',
        houseNo: row.houseNo || '',
        serialNo: '',
        religion: row.religion || '',
        authId: ADMIN_PASSWORD,
        tags: row.category && row.category !== 'General' ? [row.category] : [],
        address: 'San Satsole, Karakachia, Khunta, Mayurbhanj',
        familyId: '#SS-FAM-' + Math.floor(1000 + Math.random() * 9000),
        stats: buildFamilyStats([]),
        familyMembers: [],
      }
      working.push(newFamily)
      newFamilies.push(newFamily)
      fIdx = working.length - 1
    }

    const fam = working[fIdx]
    const mIdx = findMatchingMemberIndex(fam.familyMembers, row.member)

    if (mIdx !== -1) {
      if (onDuplicate === 'skip') {
        skipped++
        continue
      }
      const prev = fam.familyMembers[mIdx]
      const merged = {
        ...prev,
        name: row.member.name || prev.name,
        nameOd: row.member.nameOd || prev.nameOd || '',
        initials: row.member.initials || prev.initials,
        role: prev.role || 'Member',
        relation: row.member.relation || prev.relation || '',
        religion: row.member.religion || prev.religion || '',
        gender: row.member.gender || prev.gender || '',
        dob: row.member.dob || prev.dob || '',
        age: row.member.age || prev.age || 0,
        marital: row.member.marital || prev.marital || '',
        mobile: row.member.mobile || prev.mobile || '',
        aadhaar: row.member.aadhaar || prev.aadhaar || '',
        epicNo: row.member.epicNo || prev.epicNo || '',
        serialNo: row.member.serialNo || prev.serialNo || '',
        education: row.member.education || prev.education || '',
        occupation: row.member.occupation || prev.occupation || '',
        photoUrl: prev.photoUrl || row.member.photoUrl || '',
        unmapped: prev.unmapped ?? true,
      }
      fam.familyMembers[mIdx] = merged
      if (row.houseNo && !fam.houseNo) fam.houseNo = row.houseNo
      if (!isNewFamily && fam.id) touchedExistingIds.add(fam.id)
      updated++
    } else {
      const nextMember = { ...row.member, role: 'Member', unmapped: true }
      fam.familyMembers.push(nextMember)
      if (row.houseNo && !fam.houseNo) fam.houseNo = row.houseNo
      if (!isNewFamily && fam.id) touchedExistingIds.add(fam.id)
      added++
    }
  }

  for (const fam of working) {
    if (fam.id && touchedExistingIds.has(fam.id)) {
      const stats = buildFamilyStats(fam.familyMembers)
      fam.stats = stats
      await updateDoc(doc(db, 'families', fam.id), {
        familyMembers: fam.familyMembers,
        stats,
        houseNo: fam.houseNo || '',
        serialNo: fam.serialNo || '',
        mobile: fam.mobile || '',
        religion: fam.religion || '',
      })
      writeLocalCache(familyCacheKey(fam.id), fam)
    }
  }

  for (const newFam of newFamilies) {
    const ref = doc(col)
    newFam.stats = buildFamilyStats(newFam.familyMembers)
    await setDoc(ref, newFam)
    newFam.id = ref.id
    writeLocalCache(familyCacheKey(ref.id), newFam)
  }

  const sorted = [...working].sort((a, b) =>
    String(a.headName || '').localeCompare(String(b.headName || ''))
  )
  syncFamilyCaches(sorted)

  return {
    added,
    updated,
    skipped,
    createdFamilies: newFamilies.length,
    families: sorted,
  }
}

export async function makeMemberFamilyHead(familyId, memberIndex) {
  assertOnlineForWrite()
  const ref = doc(db, 'families', familyId)
  const snap = await getDoc(ref)
  if (!snap.exists()) return null
  const data = snap.data()
  const members = [...(data.familyMembers || [])]
  if (memberIndex < 0 || memberIndex >= members.length) return null

  const chosen = { ...members[memberIndex], role: 'Head', relation: '', unmapped: false }
  const nextMembers = members.map((m, i) =>
    i === memberIndex
      ? chosen
      : { ...m, role: m.role === 'Head' ? 'Member' : (m.role || 'Member') }
  )

  const headName = chosen.name || data.headName
  const mobile = chosen.mobile || data.mobile || ''
  const religion = chosen.religion || data.religion || ''
  const serialNo = chosen.serialNo || data.serialNo || ''
  const stats = buildFamilyStats(nextMembers)

  await updateDoc(ref, {
    familyMembers: nextMembers,
    headName,
    head: headName,
    hasHead: true,
    mobile,
    religion,
    serialNo,
    stats,
  })

  const updatedFamily = {
    id: familyId,
    ...data,
    familyMembers: nextMembers,
    headName,
    head: headName,
    hasHead: true,
    mobile,
    religion,
    serialNo,
    stats,
  }
  writeLocalCache(familyCacheKey(familyId), updatedFamily)
  updateCachedFamily(familyId, () => updatedFamily)
  return updatedFamily
}

export async function moveMemberToFamily(sourceFamilyId, memberIndex, targetFamilyId, updatedMember) {
  assertOnlineForWrite()
  if (!sourceFamilyId || !targetFamilyId || sourceFamilyId === targetFamilyId) return null
  const sourceRef = doc(db, 'families', sourceFamilyId)
  const targetRef = doc(db, 'families', targetFamilyId)
  const [sourceSnap, targetSnap] = await Promise.all([getDoc(sourceRef), getDoc(targetRef)])
  if (!sourceSnap.exists() || !targetSnap.exists()) {
    throw new Error('Source or target family not found')
  }

  const sourceData = sourceSnap.data()
  const targetData = targetSnap.data()
  const sourceMembers = [...(sourceData.familyMembers || [])]
  if (memberIndex < 0 || memberIndex >= sourceMembers.length) {
    throw new Error('Member not found')
  }

  const [removed] = sourceMembers.splice(memberIndex, 1)
  const makeTargetHead = updatedMember?.role === 'Head'
  const movedMember = {
    ...removed,
    ...(updatedMember || {}),
    role: makeTargetHead ? 'Head' : 'Member',
    unmapped: false,
    ...(makeTargetHead ? { relation: '' } : {}),
  }

  let targetMembers = [...(targetData.familyMembers || [])]
  if (makeTargetHead) {
    targetMembers = targetMembers.map(m => ({ ...m, role: m.role === 'Head' ? 'Member' : (m.role || 'Member') }))
  }
  targetMembers.push(movedMember)
  const targetIndex = targetMembers.length - 1
  const targetStats = buildFamilyStats(targetMembers)

  const targetPayload = {
    familyMembers: targetMembers,
    stats: targetStats,
  }
  if (makeTargetHead) {
    targetPayload.headName = movedMember.name || targetData.headName
    targetPayload.head = movedMember.name || targetData.head
    targetPayload.hasHead = true
    if (movedMember.mobile) targetPayload.mobile = movedMember.mobile
    if (movedMember.religion) targetPayload.religion = movedMember.religion
    if (movedMember.serialNo) targetPayload.serialNo = movedMember.serialNo
  }

  await updateDoc(targetRef, targetPayload)
  const nextTargetFamily = { id: targetFamilyId, ...targetData, ...targetPayload }
  writeLocalCache(familyCacheKey(targetFamilyId), nextTargetFamily)

  const deleteEmptySource = sourceMembers.length === 0 && (!sourceData.head || sourceData.hasHead === false)
  if (deleteEmptySource) {
    await deleteDoc(sourceRef)
    try { localStorage.removeItem(familyCacheKey(sourceFamilyId)) } catch {}
  } else {
    const sourceStats = buildFamilyStats(sourceMembers)
    const sourcePayload = { familyMembers: sourceMembers, stats: sourceStats }
    if (removed.role === 'Head') {
      sourcePayload.head = ''
      sourcePayload.hasHead = false
    }
    await updateDoc(sourceRef, sourcePayload)
    const nextSourceFamily = { id: sourceFamilyId, ...sourceData, ...sourcePayload }
    writeLocalCache(familyCacheKey(sourceFamilyId), nextSourceFamily)
  }

  const cachedList = readLocalCache(CACHE_KEYS.families, null)
  if (Array.isArray(cachedList)) {
    const nextList = cachedList
      .filter(f => !(deleteEmptySource && f.id === sourceFamilyId))
      .map(f => {
        if (f.id === targetFamilyId) return nextTargetFamily
        if (!deleteEmptySource && f.id === sourceFamilyId) {
          return readLocalCache(familyCacheKey(sourceFamilyId), f)
        }
        return f
      })
      .sort((a, b) => String(a.headName || '').localeCompare(String(b.headName || '')))
    syncFamilyCaches(nextList)
  }

  return { targetFamily: nextTargetFamily, targetIndex, deletedSource: deleteEmptySource }
}
