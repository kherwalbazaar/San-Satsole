import type { AgeGroup, AgeSource, ComputedAgeGroup, Voter } from '../../types/voter'

export interface AgeGroupOption {
  value: AgeGroup
  label: string
}

export const AGE_GROUP_OPTIONS: AgeGroupOption[] = [
  { value: 'all', label: 'All Ages' },
  { value: '18-25', label: '18–25 First-Time' },
  { value: '26-59', label: '26–59' },
  { value: '60-79', label: '60–79 Senior' },
  { value: '80+', label: '80+ Elderly' },
  { value: 'under-18', label: 'Under 18 / Upcoming' },
]

interface Ymd {
  year: number
  month: number // 1-12
  day: number // 1-31
}

/** Strictly parses a YYYY-MM-DD (or ISO date-time) string into calendar parts. */
function parseYmd(value: string): Ymd | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim())
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const check = new Date(Date.UTC(year, month - 1, day))
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null
  }
  return { year, month, day }
}

/** Validates a YYYY-MM-DD date string. */
export function isValidDob(value: string): boolean {
  return parseYmd(value) !== null
}

/**
 * Computes a voter's completed age in years as of `asOfDate`.
 *
 * Primary rule  : when `dob` is present, exact completed years are calculated
 *                 (month and day are respected, not just the year difference).
 * Fallback rule : only when `dob` is absent, `base_age + (asOfYear - added_year)`.
 * Clamp         : never negative; returns `null` when no usable data exists.
 */
export function getVoterAge(voter: AgeSource | null | undefined, asOfDate: Date = new Date()): number | null {
  if (!voter) return null

  const asOf = asOfDate instanceof Date && !isNaN(asOfDate.getTime()) ? asOfDate : new Date()
  const asOfYear = asOf.getFullYear()
  const asOfMonth = asOf.getMonth() + 1
  const asOfDay = asOf.getDate()

  // Primary rule: exact age from DOB
  if (voter.dob) {
    const birth = parseYmd(String(voter.dob))
    if (birth) {
      let age = asOfYear - birth.year
      if (asOfMonth < birth.month || (asOfMonth === birth.month && asOfDay < birth.day)) {
        age -= 1
      }
      return Math.max(0, age)
    }
  }

  // Fallback rule: legacy approximate age (only reached when DOB is missing/invalid)
  const baseAge = voter.base_age
  const addedYear = voter.added_year
  if (
    typeof baseAge === 'number' &&
    Number.isFinite(baseAge) &&
    typeof addedYear === 'number' &&
    Number.isFinite(addedYear)
  ) {
    const age = baseAge + (asOfYear - addedYear)
    return Math.max(0, age)
  }

  return null
}

/** Display helper: age or "N/A". */
export function formatVoterAge(voter: AgeSource | null | undefined, asOfDate: Date = new Date()): string {
  const age = getVoterAge(voter, asOfDate)
  return age === null ? 'N/A' : String(age)
}

/** Buckets an age into the dashboard's age groups. */
export function getAgeGroup(age: number | null): ComputedAgeGroup {
  if (age === null) return 'unknown'
  if (age < 18) return 'under-18'
  if (age <= 25) return '18-25'
  if (age <= 59) return '26-59'
  if (age <= 79) return '60-79'
  return '80+'
}

/** Age-group filter predicate. `all` matches everyone, including unknown ages. */
export function matchesAgeGroup(age: number | null, group: AgeGroup): boolean {
  if (group === 'all') return true
  return getAgeGroup(age) === group
}

export function getAgeGroupLabel(group: ComputedAgeGroup): string {
  switch (group) {
    case 'under-18':
      return 'Under 18 / Upcoming'
    case '18-25':
      return '18–25 First-Time'
    case '26-59':
      return '26–59'
    case '60-79':
      return '60–79 Senior'
    case '80+':
      return '80+ Elderly'
    default:
      return 'Unknown age'
  }
}

/** Tailwind badge classes for each age group. */
export function getAgeGroupBadgeClass(group: ComputedAgeGroup): string {
  switch (group) {
    case 'under-18':
      return 'bg-amber-50 text-amber-700 border-amber-200'
    case '18-25':
      return 'bg-sky-50 text-sky-700 border-sky-200'
    case '26-59':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    case '60-79':
      return 'bg-violet-50 text-violet-700 border-violet-200'
    case '80+':
      return 'bg-rose-50 text-rose-700 border-rose-200'
    default:
      return 'bg-gray-50 text-gray-500 border-gray-200'
  }
}

/** Returns YYYY-MM-DD using local calendar date (safe for <input type="date">). */
export function toDateInputValue(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Parses YYYY-MM-DD as a local Date; falls back to today. */
export function parseAsOfDate(value: string): Date {
  const parts = parseYmd(value || '')
  if (!parts) return new Date()
  return new Date(parts.year, parts.month - 1, parts.day)
}

/** Readable date, e.g. "22 Dec 2026". */
export function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export interface BoothSummary {
  total: number
  male: number
  female: number
  other: number
  firstTime: number
  senior60: number
  elderly80: number
  upcoming: number
  unknownAge: number
}

/** Live summary cards, recomputed against the selected as-of date. */
export function summarizeVoters(voters: Voter[], asOfDate: Date): BoothSummary {
  const summary: BoothSummary = {
    total: 0,
    male: 0,
    female: 0,
    other: 0,
    firstTime: 0,
    senior60: 0,
    elderly80: 0,
    upcoming: 0,
    unknownAge: 0,
  }

  for (const voter of voters) {
    summary.total += 1
    if (voter.gender === 'Male') summary.male += 1
    else if (voter.gender === 'Female') summary.female += 1
    else if (voter.gender === 'Other') summary.other += 1

    const age = getVoterAge(voter, asOfDate)
    if (age === null) {
      summary.unknownAge += 1
      continue
    }
    if (age < 18) summary.upcoming += 1
    if (age >= 18 && age <= 25) summary.firstTime += 1
    if (age >= 60) summary.senior60 += 1
    if (age >= 80) summary.elderly80 += 1
  }

  return summary
}
