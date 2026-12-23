export type Gender = 'Male' | 'Female' | 'Other'

/** Row shape of a document in the Firestore `voters` collection. */
export interface Voter {
  id: string
  booth_no: string
  serial_no: number | null
  epic_no: string | null
  full_name: string
  relative_name: string | null
  gender: Gender | null
  /** Date of birth in YYYY-MM-DD format. Primary age source. */
  dob: string | null
  /** Legacy fallback only: age recorded in added_year. Used only when dob is null. */
  base_age: number | null
  /** Legacy fallback only: year base_age was recorded. Used only when dob is null. */
  added_year: number | null
  mobile_no: string | null
  ward_or_village: string | null
  house_no: string | null
  is_active: boolean
  created_at: string
}

/** Payload for creating/updating a voter. `id` is present only when editing. */
export interface VoterInput {
  id?: string
  booth_no: string
  serial_no: number | null
  epic_no: string | null
  full_name: string
  relative_name: string | null
  gender: Gender | null
  dob: string | null
  base_age: number | null
  added_year: number | null
  mobile_no: string | null
  ward_or_village: string | null
  house_no: string | null
  is_active: boolean
}

/** Minimal fields needed to compute age. */
export interface AgeSource {
  dob?: string | null
  base_age?: number | null
  added_year?: number | null
}

export type AgeGroup =
  | 'all'
  | '18-25'
  | '26-59'
  | '60-79'
  | '80+'
  | 'under-18'

export type ComputedAgeGroup = Exclude<AgeGroup, 'all'> | 'unknown'
