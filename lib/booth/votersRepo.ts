import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore'
import type { Gender, Voter, VoterInput } from '../../types/voter'
import { BOOTH_PROJECT_ID, boothDb, isFirebaseConfigured } from './firebase'
import { CACHE_KEYS, assertOnlineForWrite, fetchWithLocalCache, readLocalCache, writeLocalCache } from '../localCache'

export { BOOTH_PROJECT_ID, isFirebaseConfigured }

/** Firestore collection holding all voter records. */
export const VOTERS_COLLECTION = 'voters'

const votersCollection = () => collection(boothDb, VOTERS_COLLECTION)

/* -------------------------------------------------------------------------- */
/*  Firestore ↔ Voter mapping                                                 */
/* -------------------------------------------------------------------------- */

function asStringOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null
}

function asNumberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

/** Accepts ISO strings, Firestore Timestamps (any SDK) and Dates. */
function normalizeCreatedAt(value: unknown): string {
  if (typeof value === 'string' && value) return value
  if (value instanceof Date) return value.toISOString()
  if (value && typeof value === 'object') {
    const maybeTimestamp = value as { toDate?: () => Date; seconds?: number }
    if (typeof maybeTimestamp.toDate === 'function') {
      try {
        return maybeTimestamp.toDate().toISOString()
      } catch {
        /* fall through */
      }
    }
    if (typeof maybeTimestamp.seconds === 'number') {
      return new Date(maybeTimestamp.seconds * 1000).toISOString()
    }
  }
  return new Date().toISOString()
}

function mapVoter(id: string, data: DocumentData): Voter {
  const gender: Gender | null =
    data.gender === 'Male' || data.gender === 'Female' || data.gender === 'Other' ? data.gender : null

  return {
    id,
    booth_no: typeof data.booth_no === 'string' ? data.booth_no : String(data.booth_no ?? ''),
    serial_no: asNumberOrNull(data.serial_no),
    epic_no: asStringOrNull(data.epic_no),
    full_name: typeof data.full_name === 'string' ? data.full_name : '',
    relative_name: asStringOrNull(data.relative_name),
    gender,
    dob: asStringOrNull(data.dob),
    base_age: asNumberOrNull(data.base_age),
    added_year: asNumberOrNull(data.added_year),
    mobile_no: asStringOrNull(data.mobile_no),
    ward_or_village: asStringOrNull(data.ward_or_village),
    house_no: asStringOrNull(data.house_no),
    is_active: data.is_active !== false,
    created_at: normalizeCreatedAt(data.created_at),
  }
}

/**
 * Converts validated form/CSV input into the exact Firestore document shape.
 * EPIC numbers are stored upper-case so lookups and uniqueness checks match.
 * `undefined` values are never written (Firestore rejects them).
 */
function toDocumentData(input: VoterInput): Omit<Voter, 'id' | 'created_at'> {
  return {
    booth_no: input.booth_no.trim(),
    serial_no: input.serial_no ?? null,
    epic_no: input.epic_no ? input.epic_no.trim().toUpperCase() : null,
    full_name: input.full_name.trim(),
    relative_name: input.relative_name?.trim() || null,
    gender: input.gender ?? null,
    // DOB is the primary, always-current age source. When it is present the
    // legacy fallback fields are cleared so stale approximate ages can never
    // take over if the DOB is later removed.
    dob: input.dob || null,
    base_age: input.dob ? null : input.base_age ?? null,
    added_year: input.dob ? null : input.added_year ?? null,
    mobile_no: input.mobile_no?.trim() || null,
    ward_or_village: input.ward_or_village?.trim() || null,
    house_no: input.house_no?.trim() || null,
    is_active: input.is_active !== false,
  }
}

/* -------------------------------------------------------------------------- */
/*  Errors                                                                    */
/* -------------------------------------------------------------------------- */

function friendlyFirestoreError(err: unknown): Error {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : ''

  if (code === 'permission-denied') {
    return new Error(
      `Firestore (${BOOTH_PROJECT_ID}) denied access. Publish the rules in firestore.rules to this project — see FIREBASE_SETUP.md.`
    )
  }
  if (code === 'unavailable' || code === 'deadline-exceeded' || code === 'failed-precondition') {
    return new Error('Could not reach Firebase Firestore. Check your internet connection and try again.')
  }
  if (code === 'not-found') {
    return new Error('Voter not found. They may have been removed from Firestore.')
  }
  if (err instanceof Error) return err
  return new Error('Unexpected Firestore error. Please try again.')
}

async function withFirestore<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation()
  } catch (err) {
    throw friendlyFirestoreError(err)
  }
}

/* -------------------------------------------------------------------------- */
/*  Public repository API                                                     */
/* -------------------------------------------------------------------------- */

function sortVoters(voters: Voter[]): Voter[] {
  return [...voters].sort((a, b) => {
    const booth = a.booth_no.localeCompare(b.booth_no, undefined, { numeric: true })
    if (booth !== 0) return booth
    const sa = a.serial_no ?? Number.MAX_SAFE_INTEGER
    const sb = b.serial_no ?? Number.MAX_SAFE_INTEGER
    if (sa !== sb) return sa - sb
    return a.full_name.localeCompare(b.full_name)
  })
}

/** Returns all voter records (including archived) sorted by booth, serial, name. */
export async function listVoters(): Promise<Voter[]> {
  return fetchWithLocalCache(
    CACHE_KEYS.voters,
    () =>
      withFirestore(async () => {
        const snapshot = await getDocs(votersCollection())
        return sortVoters(snapshot.docs.map(d => mapVoter(d.id, d.data())))
      }),
    { emptyFallback: [] as Voter[] }
  )
}

/** Finds another voter that already uses `epicKey` (upper-case), excluding `ignoreId`. */
async function findEpicConflict(epicKey: string, ignoreId?: string): Promise<string | null> {
  const snapshot = await getDocs(query(votersCollection(), where('epic_no', '==', epicKey)))
  const conflict = snapshot.docs.find(d => d.id !== ignoreId)
  return conflict ? conflict.id : null
}

/** Creates a new voter or updates an existing one (when `input.id` is set). */
export async function saveVoter(input: VoterInput): Promise<Voter> {
  assertOnlineForWrite()
  return withFirestore(async () => {
    const { id } = input
    const data = toDocumentData(input)

    // Firestore has no unique index, so enforce unique EPIC numbers here.
    if (data.epic_no) {
      const conflictId = await findEpicConflict(data.epic_no, id)
      if (conflictId) throw new Error('A voter with this EPIC number already exists.')
    }

    if (id) {
      const ref = doc(boothDb, VOTERS_COLLECTION, id)
      const existing = await getDoc(ref)
      if (!existing.exists()) throw new Error('Voter not found.')
      await updateDoc(ref, { ...data })
      const updated = await getDoc(ref)
      const saved = mapVoter(updated.id, updated.data() ?? data)
      const cached = readLocalCache<Voter[]>(CACHE_KEYS.voters, [])
      if (Array.isArray(cached) && cached.length > 0) {
        writeLocalCache(CACHE_KEYS.voters, sortVoters(cached.map(v => (v.id === saved.id ? saved : v))))
      }
      return saved
    }

    const createdAt = new Date().toISOString()
    const ref = await addDoc(votersCollection(), { ...data, created_at: createdAt })
    const saved = { ...data, id: ref.id, created_at: createdAt }
    const cached = readLocalCache<Voter[]>(CACHE_KEYS.voters, [])
    if (Array.isArray(cached)) {
      writeLocalCache(CACHE_KEYS.voters, sortVoters([...cached, saved]))
    }
    return saved
  })
}

/** Soft-deletes a voter by setting is_active = false (the record is preserved). */
export async function archiveVoter(id: string): Promise<void> {
  assertOnlineForWrite()
  return withFirestore(async () => {
    await updateDoc(doc(boothDb, VOTERS_COLLECTION, id), { is_active: false })
    const cached = readLocalCache<Voter[]>(CACHE_KEYS.voters, [])
    if (Array.isArray(cached) && cached.length > 0) {
      writeLocalCache(CACHE_KEYS.voters, cached.map(v => (v.id === id ? { ...v, is_active: false } : v)))
    }
  })
}

export interface ImportSummary {
  added: number
  updated: number
}

/**
 * Bulk insert/update voters.
 * Rows whose EPIC number matches an existing Firestore record update that
 * record; everything else (including rows without an EPIC number) is added.
 * Writes are committed in batches to keep large imports fast and stay well
 * below Firestore's 500-writes-per-batch limit.
 */
export async function bulkImportVoters(inputs: VoterInput[]): Promise<ImportSummary> {
  assertOnlineForWrite()
  return withFirestore(async () => {
    const summary: ImportSummary = { added: 0, updated: 0 }
    if (inputs.length === 0) return summary

    const existing = await getDocs(votersCollection())
    const byEpic = new Map<string, string>()
    for (const d of existing.docs) {
      const epic = d.data().epic_no
      if (typeof epic === 'string' && epic) byEpic.set(epic.toUpperCase(), d.id)
    }

    const BATCH_LIMIT = 400
    let batch = writeBatch(boothDb)
    let pending = 0

    const commit = async () => {
      if (pending === 0) return
      await batch.commit()
      batch = writeBatch(boothDb)
      pending = 0
    }

    for (const input of inputs) {
      const data = toDocumentData(input)
      const key = data.epic_no
      const existingId = key ? byEpic.get(key) : undefined

      if (existingId) {
        batch.update(doc(boothDb, VOTERS_COLLECTION, existingId), { ...data })
        summary.updated += 1
      } else {
        const ref = doc(votersCollection())
        batch.set(ref, { ...data, created_at: new Date().toISOString() })
        if (key) byEpic.set(key, ref.id)
        summary.added += 1
      }

      pending += 1
      if (pending >= BATCH_LIMIT) await commit()
    }

    await commit()
    return summary
  })
}

/* -------------------------------------------------------------------------- */
/*  Optional sample data (for quick testing of the Firebase connection)       */
/* -------------------------------------------------------------------------- */

type SampleVoter = Omit<VoterInput, 'id' | 'is_active'>

const SAMPLE_VOTERS: SampleVoter[] = [
  { booth_no: '261', serial_no: 1, epic_no: 'OD062200001', full_name: 'Bikash Patra', relative_name: 'Hari Patra', gender: 'Male', dob: '1993-06-07', base_age: null, added_year: null, mobile_no: '9876500001', ward_or_village: 'San Satsole', house_no: 'H-12' },
  { booth_no: '261', serial_no: 2, epic_no: 'OD062200002', full_name: 'Sumitra Singh', relative_name: 'Raghunath Singh', gender: 'Female', dob: null, base_age: 50, added_year: 2025, mobile_no: '9876500002', ward_or_village: 'San Satsole', house_no: 'H-19' },
  { booth_no: '261', serial_no: 3, epic_no: 'OD062200003', full_name: 'Manoj Kumar Nayak', relative_name: 'Bijay Nayak', gender: 'Male', dob: '2003-09-15', base_age: null, added_year: null, mobile_no: '9876500003', ward_or_village: 'San Satsole', house_no: 'H-04' },
  { booth_no: '261', serial_no: 4, epic_no: 'OD062200004', full_name: 'Pramila Mahanta', relative_name: 'Kailash Mahanta', gender: 'Female', dob: '2005-01-20', base_age: null, added_year: null, mobile_no: '9876500004', ward_or_village: 'San Satsole', house_no: 'H-27' },
  { booth_no: '261', serial_no: 5, epic_no: 'OD062200005', full_name: 'Rabi Narayan Das', relative_name: 'Late Gopinath Das', gender: 'Male', dob: '1962-04-12', base_age: null, added_year: null, mobile_no: '9876500005', ward_or_village: 'San Satsole', house_no: 'H-08' },
  { booth_no: '261', serial_no: 6, epic_no: 'OD062200006', full_name: 'Sasmita Sahoo', relative_name: 'Baidhar Sahoo', gender: 'Female', dob: '1958-08-30', base_age: null, added_year: null, mobile_no: '9876500006', ward_or_village: 'San Satsole', house_no: 'H-15' },
  { booth_no: '261', serial_no: 7, epic_no: 'OD062200007', full_name: 'Debendra Nath Sahu', relative_name: 'Late Nilamani Sahu', gender: 'Male', dob: '1943-02-11', base_age: null, added_year: null, mobile_no: '9876500007', ward_or_village: 'San Satsole', house_no: 'H-02' },
  { booth_no: '261', serial_no: 8, epic_no: 'OD062200008', full_name: 'Kuni Dei', relative_name: 'Late Kartik Dei', gender: 'Female', dob: '1940-07-19', base_age: null, added_year: null, mobile_no: '9876500008', ward_or_village: 'San Satsole', house_no: 'H-31' },
  { booth_no: '261', serial_no: 9, epic_no: 'OD062200009', full_name: 'Arjun Tudu', relative_name: 'Mangal Tudu', gender: 'Male', dob: null, base_age: 35, added_year: 2024, mobile_no: '9876500009', ward_or_village: 'San Satsole', house_no: 'H-22' },
  { booth_no: '261', serial_no: 10, epic_no: 'OD062200010', full_name: 'Puja Nayak', relative_name: 'Bijay Nayak', gender: 'Female', dob: '2002-03-08', base_age: null, added_year: null, mobile_no: '9876500010', ward_or_village: 'San Satsole', house_no: 'H-04' },
  { booth_no: '261', serial_no: 11, epic_no: 'OD062200011', full_name: 'Rakesh Mallick', relative_name: 'Dhaneswar Mallick', gender: 'Male', dob: '2008-12-25', base_age: null, added_year: null, mobile_no: '9876500011', ward_or_village: 'San Satsole', house_no: 'H-17' },
  { booth_no: '261', serial_no: 12, epic_no: 'OD062200012', full_name: 'Ananya Rout', relative_name: 'Prasanta Rout', gender: 'Female', dob: '2010-05-05', base_age: null, added_year: null, mobile_no: null, ward_or_village: 'San Satsole', house_no: 'H-25' },
  { booth_no: '261', serial_no: 13, epic_no: 'OD062200013', full_name: 'Sanjay Barik', relative_name: 'Harihar Barik', gender: 'Male', dob: '1985-06-30', base_age: null, added_year: null, mobile_no: '9876500013', ward_or_village: 'San Satsole', house_no: 'H-09' },
  { booth_no: '261', serial_no: 14, epic_no: 'OD062200014', full_name: 'Mamata Majhi', relative_name: 'Sukadev Majhi', gender: 'Female', dob: null, base_age: 28, added_year: 2025, mobile_no: '9876500014', ward_or_village: 'San Satsole', house_no: 'H-33' },
  { booth_no: '261', serial_no: 15, epic_no: 'OD062200015', full_name: 'Kartik Chandra Giri', relative_name: 'Late Anadi Giri', gender: 'Male', dob: '1946-01-01', base_age: null, added_year: null, mobile_no: '9876500015', ward_or_village: 'San Satsole', house_no: 'H-06' },
  { booth_no: '261', serial_no: 16, epic_no: 'OD062200016', full_name: 'Tapan Kumar Jena', relative_name: 'Raghunath Jena', gender: 'Male', dob: '1979-10-10', base_age: null, added_year: null, mobile_no: '9876500016', ward_or_village: 'San Satsole', house_no: 'H-14' },
  { booth_no: '261', serial_no: 17, epic_no: null, full_name: 'Sabitri Behera', relative_name: 'Fakir Behera', gender: 'Female', dob: '1990-02-17', base_age: null, added_year: null, mobile_no: '9876500017', ward_or_village: 'San Satsole', house_no: 'H-21' },
  { booth_no: '623', serial_no: 1, epic_no: 'OD062300001', full_name: 'Laxmi Priya Das', relative_name: 'Ashok Das', gender: 'Female', dob: '1998-07-12', base_age: null, added_year: null, mobile_no: '9876500018', ward_or_village: 'Bahanada', house_no: 'B-07' },
  { booth_no: '623', serial_no: 2, epic_no: 'OD062300002', full_name: 'Ashok Pradhan', relative_name: 'Late Madhab Pradhan', gender: 'Male', dob: '1960-03-21', base_age: null, added_year: null, mobile_no: '9876500019', ward_or_village: 'Bahanada', house_no: 'B-11' },
]

export const SAMPLE_VOTER_COUNT = SAMPLE_VOTERS.length

/**
 * Loads the built-in sample voters into Firestore, but only when the `voters`
 * collection is completely empty (so it can never overwrite real data).
 */
export async function seedSampleVoters(): Promise<number> {
  return withFirestore(async () => {
    const existing = await getDocs(votersCollection())
    if (!existing.empty) {
      throw new Error('Sample data was not loaded because the voters collection already contains records.')
    }

    const createdAt = new Date().toISOString()
    const batch = writeBatch(boothDb)
    for (const voter of SAMPLE_VOTERS) {
      const ref = doc(votersCollection())
      batch.set(ref, { ...toDocumentData({ ...voter, is_active: true }), created_at: createdAt })
    }
    await batch.commit()
    return SAMPLE_VOTERS.length
  })
}
