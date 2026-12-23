import { useMemo, useState, type FormEvent } from 'react'
import type { AgeSource, Gender, Voter, VoterInput } from '../../types/voter'
import {
  formatDisplayDate,
  getAgeGroup,
  getAgeGroupBadgeClass,
  getAgeGroupLabel,
  getVoterAge,
  isValidDob,
} from '../../lib/booth/voterAge'

export interface VoterFormProps {
  initial?: Voter | null
  defaultBooth?: string
  asOfDate: Date
  onSubmit: (input: VoterInput) => Promise<void> | void
  onCancel: () => void
}

const inputCls =
  'w-full mt-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent disabled:bg-gray-50'
const labelCls = 'text-xs font-semibold text-gray-500 uppercase tracking-wide'

export default function VoterForm({ initial, defaultBooth, asOfDate, onSubmit, onCancel }: VoterFormProps) {
  const isEdit = Boolean(initial?.id)
  const todayStr = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`
  const currentYear = asOfDate.getFullYear()

  const [boothNo, setBoothNo] = useState(initial?.booth_no ?? defaultBooth ?? '')
  const [serialNo, setSerialNo] = useState(initial?.serial_no != null ? String(initial.serial_no) : '')
  const [epicNo, setEpicNo] = useState(initial?.epic_no ?? '')
  const [fullName, setFullName] = useState(initial?.full_name ?? '')
  const [relativeName, setRelativeName] = useState(initial?.relative_name ?? '')
  const [gender, setGender] = useState<Gender | ''>(initial?.gender ?? '')

  const [dobUnknown, setDobUnknown] = useState(Boolean(initial && !initial.dob))
  const [dob, setDob] = useState(initial?.dob ?? '')
  const [baseAge, setBaseAge] = useState(initial?.base_age != null ? String(initial.base_age) : '')
  const [addedYear, setAddedYear] = useState(initial?.added_year != null ? String(initial.added_year) : String(currentYear))

  const [mobileNo, setMobileNo] = useState(initial?.mobile_no ?? '')
  const [wardOrVillage, setWardOrVillage] = useState(initial?.ward_or_village ?? '')
  const [houseNo, setHouseNo] = useState(initial?.house_no ?? '')

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  // Live age preview (recalculated on every keystroke against the as-of date)
  const preview = useMemo(() => {
    const parsedBaseAge = dobUnknown && baseAge.trim() !== '' ? Number(baseAge) : null
    const parsedAddedYear = dobUnknown && addedYear.trim() !== '' ? Number(addedYear) : null
    const source: AgeSource = dobUnknown
      ? { dob: null, base_age: parsedBaseAge, added_year: parsedAddedYear }
      : { dob: dob.trim() || null }
    const age = getVoterAge(source, asOfDate)
    const group = getAgeGroup(age)
    return { age, group, label: getAgeGroupLabel(group), badgeClass: getAgeGroupBadgeClass(group) }
  }, [dobUnknown, dob, baseAge, addedYear, asOfDate])

  const validate = (): Record<string, string> => {
    const next: Record<string, string> = {}

    if (!boothNo.trim()) next.boothNo = 'Booth number is required.'
    if (!fullName.trim()) next.fullName = 'Full name is required.'

    if (serialNo.trim() !== '') {
      const n = Number(serialNo)
      if (!Number.isInteger(n) || n < 0) next.serialNo = 'Serial number must be a whole number.'
    }

    if (!dobUnknown) {
      if (!dob.trim()) {
        next.dob = 'Enter date of birth, or switch on "DOB unknown".'
      } else if (!isValidDob(dob)) {
        next.dob = 'Enter a valid date of birth (YYYY-MM-DD).'
      } else if (dob > todayStr) {
        next.dob = 'Date of birth cannot be in the future.'
      }
    } else {
      const ageNum = Number(baseAge)
      if (baseAge.trim() === '' || !Number.isInteger(ageNum) || ageNum < 0 || ageNum > 130) {
        next.baseAge = 'Enter an approximate age between 0 and 130.'
      }
      const yearNum = Number(addedYear)
      if (
        addedYear.trim() === '' ||
        !Number.isInteger(yearNum) ||
        yearNum < 1900 ||
        yearNum > new Date().getFullYear() + 1
      ) {
        next.addedYear = 'Enter a valid year (e.g. 2025).'
      }
    }

    if (mobileNo.trim() !== '' && !/^\+?[0-9\s-]{6,15}$/.test(mobileNo.trim())) {
      next.mobileNo = 'Enter a valid mobile number (6–15 digits).'
    }

    return next
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError('')
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const cleanedEpic = epicNo.trim().toUpperCase()
    const input: VoterInput = {
      ...(initial?.id ? { id: initial.id } : {}),
      booth_no: boothNo.trim(),
      serial_no: serialNo.trim() === '' ? null : Number(serialNo),
      epic_no: cleanedEpic || null,
      full_name: fullName.trim(),
      relative_name: relativeName.trim() || null,
      gender: gender || null,
      dob: dobUnknown ? null : dob,
      base_age: dobUnknown ? Number(baseAge) : null,
      added_year: dobUnknown ? Number(addedYear) : null,
      mobile_no: mobileNo.trim() || null,
      ward_or_village: wardOrVillage.trim() || null,
      house_no: houseNo.trim() || null,
      is_active: initial?.is_active ?? true,
    }

    setSaving(true)
    try {
      await onSubmit(input)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save the voter. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {formError && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
          {formError}
        </div>
      )}

      {/* Identity */}
      <div>
        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Voter Identity</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="voter-booth" className={labelCls}>Booth No. *</label>
            <input id="voter-booth" value={boothNo} onChange={e => setBoothNo(e.target.value)} className={inputCls} placeholder="e.g. 261" inputMode="numeric" />
            {errors.boothNo && <p className="text-[11px] text-red-500 mt-1">{errors.boothNo}</p>}
          </div>
          <div>
            <label htmlFor="voter-serial" className={labelCls}>Serial No.</label>
            <input id="voter-serial" value={serialNo} onChange={e => setSerialNo(e.target.value)} className={inputCls} placeholder="e.g. 18" inputMode="numeric" />
            {errors.serialNo && <p className="text-[11px] text-red-500 mt-1">{errors.serialNo}</p>}
          </div>
          <div>
            <label htmlFor="voter-epic" className={labelCls}>EPIC No. (Voter ID)</label>
            <input id="voter-epic" value={epicNo} onChange={e => setEpicNo(e.target.value.toUpperCase())} className={`${inputCls} font-mono uppercase`} placeholder="e.g. OD062200018" />
            <p className="text-[11px] text-gray-400 mt-1">Optional. Must be unique when entered.</p>
          </div>
          <div>
            <label htmlFor="voter-gender" className={labelCls}>Gender</label>
            <select id="voter-gender" value={gender} onChange={e => setGender(e.target.value as Gender | '')} className={inputCls}>
              <option value="">Select</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="voter-name" className={labelCls}>Full Name *</label>
            <input id="voter-name" value={fullName} onChange={e => setFullName(e.target.value)} className={inputCls} placeholder="Enter voter's full name" autoComplete="off" />
            {errors.fullName && <p className="text-[11px] text-red-500 mt-1">{errors.fullName}</p>}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="voter-relative" className={labelCls}>Relative Name (Father / Husband / Mother)</label>
            <input id="voter-relative" value={relativeName} onChange={e => setRelativeName(e.target.value)} className={inputCls} placeholder="Enter relative's name" autoComplete="off" />
          </div>
        </div>
      </div>

      {/* Age */}
      <div>
        <div className="flex items-center justify-between gap-3 mb-3">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Age Details</h3>
          <button
            id="voter-dob-unknown"
            type="button"
            role="switch"
            aria-checked={dobUnknown}
            onClick={() => setDobUnknown(v => !v)}
            className="inline-flex items-center gap-2 cursor-pointer select-none group"
          >
            <span className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${dobUnknown ? 'bg-amber-500' : 'bg-gray-300'}`}>
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${dobUnknown ? 'translate-x-4' : 'translate-x-0.5'}`} />
            </span>
            <span className="text-xs font-semibold text-gray-600 group-hover:text-gray-800">DOB unknown (enter approximate age)</span>
          </button>
        </div>

        {!dobUnknown ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="voter-dob" className={labelCls}>Date of Birth *</label>
              <input id="voter-dob" type="date" max={todayStr} value={dob} onChange={e => setDob(e.target.value)} className={inputCls} />
              {errors.dob && <p className="text-[11px] text-red-500 mt-1">{errors.dob}</p>}
              <p className="text-[11px] text-gray-400 mt-1">Stored once — age updates automatically every year.</p>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="voter-base-age" className={labelCls}>Approximate Age *</label>
                <input id="voter-base-age" value={baseAge} onChange={e => setBaseAge(e.target.value)} className={inputCls} placeholder="e.g. 50" inputMode="numeric" />
                {errors.baseAge && <p className="text-[11px] text-red-500 mt-1">{errors.baseAge}</p>}
              </div>
              <div>
                <label htmlFor="voter-added-year" className={labelCls}>Age Recorded In Year *</label>
                <input id="voter-added-year" value={addedYear} onChange={e => setAddedYear(e.target.value)} className={inputCls} placeholder="e.g. 2025" inputMode="numeric" />
                {errors.addedYear && <p className="text-[11px] text-red-500 mt-1">{errors.addedYear}</p>}
              </div>
            </div>
            <p className="text-[11px] text-amber-700 mt-2 leading-relaxed">
              For legacy records only: age = approximate age + (current year − recorded year). Prefer a real DOB whenever it is available.
            </p>
          </div>
        )}

        {/* Live age preview */}
        <div className="mt-3 rounded-2xl border border-emerald-100 bg-emerald-50/70 px-4 py-3 flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-bold text-emerald-700/70 uppercase tracking-widest">Live Age Preview</p>
            {preview.age !== null ? (
              <p className="text-sm text-gray-800 mt-0.5">
                <span className="font-bold text-lg text-emerald-800">{preview.age}</span>{' '}
                <span className="font-semibold">years</span>
                <span className="text-gray-500"> · as of {formatDisplayDate(asOfDate)}</span>
              </p>
            ) : (
              <p className="text-sm text-gray-500 mt-0.5">N/A — enter a date of birth or approximate age</p>
            )}
          </div>
          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border whitespace-nowrap ${preview.badgeClass}`}>
            {preview.age !== null ? preview.label : 'Unknown age'}
          </span>
        </div>
      </div>

      {/* Contact */}
      <div>
        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Contact &amp; Address</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="voter-mobile" className={labelCls}>Mobile No.</label>
            <input id="voter-mobile" value={mobileNo} onChange={e => setMobileNo(e.target.value)} className={inputCls} placeholder="9876543210" inputMode="tel" />
            {errors.mobileNo && <p className="text-[11px] text-red-500 mt-1">{errors.mobileNo}</p>}
          </div>
          <div>
            <label htmlFor="voter-ward" className={labelCls}>Ward / Village</label>
            <input id="voter-ward" value={wardOrVillage} onChange={e => setWardOrVillage(e.target.value)} className={inputCls} placeholder="e.g. San Satsole" />
          </div>
          <div>
            <label htmlFor="voter-house" className={labelCls}>House No.</label>
            <input id="voter-house" value={houseNo} onChange={e => setHouseNo(e.target.value)} className={inputCls} placeholder="e.g. H-12" />
          </div>
        </div>
      </div>

      <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2 border-t border-gray-100">
        <button type="button" onClick={onCancel} disabled={saving} className="flex-1 py-3 border border-gray-200 text-gray-600 font-semibold text-sm rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="flex-1 py-3 bg-emerald-700 text-white font-semibold text-sm rounded-xl hover:bg-emerald-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5">
          <span className="material-icons-outlined text-base">{isEdit ? 'save' : 'person_add'}</span>
          {saving ? 'Saving...' : isEdit ? 'Update Voter' : 'Add Voter'}
        </button>
      </div>
    </form>
  )
}
