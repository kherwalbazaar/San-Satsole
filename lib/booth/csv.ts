import type { Gender, Voter, VoterInput } from '../../types/voter'
import { getVoterAge, isValidDob, toDateInputValue } from './voterAge'

export const CSV_COLUMNS = [
  'booth_no',
  'serial_no',
  'epic_no',
  'full_name',
  'relative_name',
  'gender',
  'dob',
  'base_age',
  'added_year',
  'mobile_no',
  'ward_or_village',
  'house_no',
  'is_active',
] as const

const EXPORT_COLUMNS = [...CSV_COLUMNS, 'age_as_of', 'age_as_of_date'] as const

export interface CsvParseResult {
  voters: VoterInput[]
  errors: string[]
}

/* -------------------------------------------------------------------------- */
/*  Writing                                                                   */
/* -------------------------------------------------------------------------- */

function escapeCsv(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return ''
  const str = String(value)
  if (/[",\r\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`
  return str
}

/** Serialises voters to CSV (with a dynamically calculated age column for the given date). */
export function votersToCsv(voters: Voter[], asOfDate: Date = new Date()): string {
  const asOfLabel = toDateInputValue(asOfDate)
  const lines: string[] = [EXPORT_COLUMNS.join(',')]

  for (const voter of voters) {
    const age = getVoterAge(voter, asOfDate)
    const row = [
      voter.booth_no,
      voter.serial_no,
      voter.epic_no,
      voter.full_name,
      voter.relative_name,
      voter.gender,
      voter.dob,
      voter.base_age,
      voter.added_year,
      voter.mobile_no,
      voter.ward_or_village,
      voter.house_no,
      voter.is_active,
      age === null ? '' : age,
      asOfLabel,
    ]
    lines.push(row.map(escapeCsv).join(','))
  }

  return lines.join('\r\n')
}

/** A small ready-to-edit CSV template for importing legacy booth lists. */
export function sampleCsvTemplate(): string {
  const header = CSV_COLUMNS.join(',')
  const rows = [
    ['261', '1', 'OD062200001', 'Bikash Patra', 'Hari Patra', 'Male', '1993-06-07', '', '', '9876500001', 'San Satsole', 'H-12', 'true'],
    ['261', '2', 'OD062200002', 'Sumitra Singh', 'Raghunath Singh', 'Female', '', '50', '2025', '9876500002', 'San Satsole', 'H-19', 'true'],
  ]
  return [header, ...rows.map(r => r.map(escapeCsv).join(','))].join('\r\n')
}

/* -------------------------------------------------------------------------- */
/*  Parsing                                                                   */
/* -------------------------------------------------------------------------- */

/** RFC-4180 style CSV parser (quotes, escaped quotes, CRLF, BOM). */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  const pushRow = () => {
    row.push(field)
    field = ''
    if (row.some(cell => cell.trim() !== '')) rows.push(row)
    row = []
  }

  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++
      pushRow()
    } else {
      field += ch
    }
  }
  if (field !== '' || row.length > 0) pushRow()

  return rows
}

type CanonicalField =
  | 'booth_no'
  | 'serial_no'
  | 'epic_no'
  | 'full_name'
  | 'relative_name'
  | 'gender'
  | 'dob'
  | 'base_age'
  | 'added_year'
  | 'mobile_no'
  | 'ward_or_village'
  | 'house_no'
  | 'is_active'

const HEADER_ALIASES: Record<string, CanonicalField> = {
  booth_no: 'booth_no', booth: 'booth_no', boothno: 'booth_no', booth_number: 'booth_no', boothnumber: 'booth_no',
  serial_no: 'serial_no', serial: 'serial_no', sl_no: 'serial_no', slno: 'serial_no', s_no: 'serial_no', sr_no: 'serial_no',
  epic_no: 'epic_no', epic: 'epic_no', epicno: 'epic_no', voter_id: 'epic_no', voterid: 'epic_no', epic_number: 'epic_no', epic_no__voter_id: 'epic_no',
  full_name: 'full_name', name: 'full_name', voter_name: 'full_name', votername: 'full_name',
  relative_name: 'relative_name', relative: 'relative_name', guardian: 'relative_name', guardian_name: 'relative_name',
  father_or_husband_name: 'relative_name', father_name: 'relative_name', husband_name: 'relative_name', relation_name: 'relative_name',
  gender: 'gender', sex: 'gender',
  dob: 'dob', date_of_birth: 'dob', birth_date: 'dob', dob_yyyy_mm_dd: 'dob',
  base_age: 'base_age', approx_age: 'base_age', approximate_age: 'base_age', age: 'base_age',
  added_year: 'added_year', year_added: 'added_year', age_year: 'added_year',
  mobile_no: 'mobile_no', mobile: 'mobile_no', phone: 'mobile_no', phone_no: 'mobile_no', contact: 'mobile_no', mobile_number: 'mobile_no',
  ward_or_village: 'ward_or_village', ward: 'ward_or_village', village: 'ward_or_village', ward_village: 'ward_or_village', ward_or_village_name: 'ward_or_village',
  house_no: 'house_no', house: 'house_no', houseno: 'house_no', house_number: 'house_no',
  is_active: 'is_active', active: 'is_active', status: 'is_active',
}

function normalizeHeader(header: string): string {
  return header.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
}

function normalizeGender(raw: string): Gender | null {
  const v = raw.trim().toLowerCase()
  if (!v) return null
  if (v === 'm' || v === 'male' || v === 'man' || v === 'ପୁରୁଷ') return 'Male'
  if (v === 'f' || v === 'female' || v === 'woman' || v === 'ମହିଳା') return 'Female'
  if (v === 'o' || v === 'other' || v === 'third gender' || v === 'third' || v === 'transgender') return 'Other'
  return null
}

/** Accepts YYYY-MM-DD, YYYY/MM/DD, DD/MM/YYYY and DD-MM-YYYY. Returns YYYY-MM-DD or null. */
export function normalizeDob(raw: string): string | null {
  const value = raw.trim()
  if (!value) return null

  let year = 0
  let month = 0
  let day = 0

  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(value)
  if (m) {
    year = Number(m[1]); month = Number(m[2]); day = Number(m[3])
  } else if ((m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(value))) {
    day = Number(m[1]); month = Number(m[2]); year = Number(m[3])
  } else {
    return null
  }

  const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  return isValidDob(iso) ? iso : null
}

function parseIntOrNull(raw: string): number | null {
  const value = raw.trim()
  if (!value) return null
  const n = Number(value)
  return Number.isInteger(n) ? n : null
}

function parseBool(raw: string): boolean {
  const v = raw.trim().toLowerCase()
  if (!v) return true
  return !['false', '0', 'no', 'inactive', 'archived'].includes(v)
}

/**
 * Converts raw CSV text into validated VoterInput records.
 * - Existing EPIC numbers are matched/updated by the repository on import.
 * - When a legacy "age" column is present without added_year, the current year
 *   is treated as the year that age was recorded.
 * - Computed export columns (age_as_of, age_as_of_date) are ignored.
 */
export function csvToVoterInputs(text: string, now: Date = new Date()): CsvParseResult {
  const rows = parseCsv(text)
  const errors: string[] = []

  if (rows.length === 0) {
    return { voters: [], errors: ['The file is empty.'] }
  }

  const headers = rows[0].map(h => HEADER_ALIASES[normalizeHeader(h)] ?? null)
  const seenFields = new Set<string>()
  headers.forEach((field, idx) => {
    if (!field) return
    if (seenFields.has(field)) {
      errors.push(`Header "${rows[0][idx]}" maps to a duplicate "${field}" column and was ignored.`)
    } else {
      seenFields.add(field)
    }
  })

  if (!seenFields.has('full_name')) errors.push('Missing required column: full_name (or name).')
  if (!seenFields.has('booth_no')) errors.push('Missing required column: booth_no (or booth).')
  if (errors.some(e => e.startsWith('Missing required column'))) {
    return { voters: [], errors }
  }

  const currentYear = now.getFullYear()
  const voters: VoterInput[] = []

  for (let r = 1; r < rows.length; r++) {
    const cells = rows[r]
    const get = (field: CanonicalField): string => {
      const idx = headers.indexOf(field)
      return idx >= 0 ? (cells[idx] ?? '') : ''
    }
    const rowLabel = `Row ${r + 1}`

    const fullName = get('full_name').trim()
    const boothNo = get('booth_no').trim()
    if (!fullName) { errors.push(`${rowLabel}: missing full_name — skipped.`); continue }
    if (!boothNo) { errors.push(`${rowLabel}: missing booth_no — skipped.`); continue }

    const rawDob = get('dob')
    let dob: string | null = null
    if (rawDob.trim()) {
      dob = normalizeDob(rawDob)
      if (!dob) {
        errors.push(`${rowLabel} (${fullName}): invalid DOB "${rawDob}" — use YYYY-MM-DD or DD/MM/YYYY.`)
      }
    }

    let baseAge = parseIntOrNull(get('base_age'))
    let addedYear = parseIntOrNull(get('added_year'))

    if (baseAge !== null && (baseAge < 0 || baseAge > 130)) {
      errors.push(`${rowLabel} (${fullName}): base_age ${baseAge} is out of range — ignored.`)
      baseAge = null
    }
    if (dob) {
      // DOB is the primary source; fallback fields are not needed.
      baseAge = null
      addedYear = null
    } else if (baseAge !== null) {
      if (addedYear === null) addedYear = currentYear
      if (addedYear < 1900 || addedYear > currentYear + 1) {
        errors.push(`${rowLabel} (${fullName}): added_year ${addedYear} is out of range — skipped.`)
        continue
      }
    } else {
      addedYear = null
    }

    const rawEpic = get('epic_no').trim().toUpperCase()
    const genderRaw = get('gender')
    const gender = normalizeGender(genderRaw)
    if (genderRaw.trim() && !gender) {
      errors.push(`${rowLabel} (${fullName}): unrecognised gender "${genderRaw.trim()}" — left blank.`)
    }

    const serialNo = parseIntOrNull(get('serial_no'))

    voters.push({
      booth_no: boothNo,
      serial_no: serialNo,
      epic_no: rawEpic || null,
      full_name: fullName,
      relative_name: get('relative_name').trim() || null,
      gender,
      dob,
      base_age: baseAge,
      added_year: addedYear,
      mobile_no: get('mobile_no').trim() || null,
      ward_or_village: get('ward_or_village').trim() || null,
      house_no: get('house_no').trim() || null,
      is_active: parseBool(get('is_active')),
    })
  }

  return { voters, errors }
}
