import * as XLSX from 'xlsx'
import { ADMIN_PASSWORD } from './admin'
import {
  getFamilyCategory,
  getInitials,
  getMemberAge,
  normalizeAadhaar,
  normalizeEpicNo,
  normalizeMobile,
} from './adminCatalog'

export const EXCEL_HEADERS = [
  'Family Head',
  'House No',
  'Family Mobile',
  'Category',
  'Religion',
  'Member Name',
  'Odia Name',
  'Role',
  'Relation',
  'Gender',
  'DOB',
  'Age',
  'Marital Status',
  'Mobile',
  'Aadhaar',
  'EPIC No',
  'Booth Serial No',
  'Education',
  'Occupation',
]

const HEADER_ALIASES = {
  familyhead: 'familyHead',
  head: 'familyHead',
  headname: 'familyHead',
  guardian: 'familyHead',
  houseno: 'houseNo',
  housenumber: 'houseNo',
  house: 'houseNo',
  familymobile: 'familyMobile',
  headmobile: 'familyMobile',
  category: 'category',
  familycategory: 'category',
  religion: 'religion',
  membername: 'name',
  name: 'name',
  fullname: 'name',
  odianame: 'nameOd',
  nameod: 'nameOd',
  role: 'role',
  relation: 'relation',
  relationwithhead: 'relation',
  gender: 'gender',
  sex: 'gender',
  dob: 'dob',
  dateofbirth: 'dob',
  age: 'age',
  maritalstatus: 'marital',
  marital: 'marital',
  marriagestatus: 'marital',
  mobile: 'mobile',
  mobilenumber: 'mobile',
  phone: 'mobile',
  aadhaar: 'aadhaar',
  aadhaarnumber: 'aadhaar',
  aadhar: 'aadhaar',
  aadharnumber: 'aadhaar',
  epicno: 'epicNo',
  epic: 'epicNo',
  epicnumber: 'epicNo',
  voterepicnumber: 'epicNo',
  voterid: 'epicNo',
  boothserialno: 'serialNo',
  serialno: 'serialNo',
  serialnumber: 'serialNo',
  boothsl: 'serialNo',
  slno: 'serialNo',
  education: 'education',
  occupation: 'occupation',
}

function normalizeHeaderKey(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

function parseExcelDob(raw) {
  if (raw == null || raw === '') return ''
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const y = raw.getFullYear()
    const m = String(raw.getMonth() + 1).padStart(2, '0')
    const d = String(raw.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 1) {
    const parsed = XLSX.SSF.parse_date_code(raw)
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${String(parsed.y).padStart(4, '0')}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`
    }
  }
  const s = String(raw).trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s
  const dmy = /^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/.exec(s)
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`
  }
  return ''
}

function normalizeGender(raw) {
  const s = String(raw || '').trim().toLowerCase()
  if (!s) return ''
  if (s === 'm' || s.startsWith('male')) return 'Male'
  if (s === 'f' || s.startsWith('female')) return 'Female'
  if (s.includes('third') || s === 'other' || s === 't') return 'Third Gender'
  return String(raw || '').trim()
}

export function buildMemberExportRows(families) {
  const rows = []
  for (const family of families || []) {
    const category = getFamilyCategory(family)
    for (const m of family.familyMembers || []) {
      const role = m.role === 'Head' ? 'Head' : 'Member'
      const mobile = m.mobile || (role === 'Head' ? family.mobile || '' : '')
      const serialNo = m.serialNo || (role === 'Head' ? family.serialNo || '' : '')
      const age = getMemberAge(m)
      rows.push({
        'Family Head': family.headName || '',
        'House No': family.houseNo || '',
        'Family Mobile': family.mobile || '',
        Category: category,
        Religion: m.religion || family.religion || '',
        'Member Name': m.name || '',
        'Odia Name': m.nameOd || '',
        Role: role,
        Relation: m.relation || '',
        Gender: m.gender || '',
        DOB: m.dob || '',
        Age: age !== null ? age : '',
        'Marital Status': m.marital || '',
        Mobile: mobile,
        Aadhaar: normalizeAadhaar(m.aadhaar || ''),
        'EPIC No': m.epicNo || '',
        'Booth Serial No': serialNo,
        Education: m.education || '',
        Occupation: m.occupation || '',
      })
    }
  }
  return rows
}

function createStyledSheet(rows) {
  const ws = XLSX.utils.json_to_sheet(rows, { header: EXCEL_HEADERS })
  ws['!cols'] = [
    { wch: 22 }, // Family Head
    { wch: 10 }, // House No
    { wch: 14 }, // Family Mobile
    { wch: 12 }, // Category
    { wch: 12 }, // Religion
    { wch: 22 }, // Member Name
    { wch: 20 }, // Odia Name
    { wch: 10 }, // Role
    { wch: 18 }, // Relation
    { wch: 12 }, // Gender
    { wch: 12 }, // DOB
    { wch: 6 },  // Age
    { wch: 14 }, // Marital Status
    { wch: 14 }, // Mobile
    { wch: 15 }, // Aadhaar
    { wch: 15 }, // EPIC No
    { wch: 14 }, // Booth Serial No
    { wch: 14 }, // Education
    { wch: 16 }, // Occupation
  ]
  // Force Aadhaar, Mobile, EPIC, House No, Serial No as text cells
  const textCols = new Set([1, 2, 10, 13, 14, 15, 16])
  const range = XLSX.utils.decode_range(ws['!ref'] || 'A1')
  for (let r = 1; r <= range.e.r; r++) {
    for (const c of textCols) {
      const addr = XLSX.utils.encode_cell({ r, c })
      const cell = ws[addr]
      if (cell && cell.v !== undefined && cell.v !== '') {
        cell.t = 's'
        cell.v = String(cell.v)
      }
    }
  }
  return ws
}

export function exportMembersToExcel(families) {
  const rows = buildMemberExportRows(families)
  const wb = XLSX.utils.book_new()
  const ws = createStyledSheet(rows)
  XLSX.utils.book_append_sheet(wb, ws, 'Members')
  const today = new Date().toISOString().slice(0, 10)
  XLSX.writeFile(wb, `satsole-members-${today}.xlsx`)
  return rows.length
}

export function downloadMembersTemplateExcel() {
  const sampleRows = [
    {
      'Family Head': 'Ramesh Tudu',
      'House No': '52',
      'Family Mobile': '9876543210',
      Category: 'BPL',
      Religion: 'Sarna',
      'Member Name': 'Ramesh Tudu',
      'Odia Name': 'ରମେଶ ଟୁଡୁ',
      Role: 'Member',
      Relation: '',
      Gender: 'Male',
      DOB: '1980-05-15',
      Age: 46,
      'Marital Status': 'Married',
      Mobile: '9876543210',
      Aadhaar: '123456789012',
      'EPIC No': 'ABC1234567',
      'Booth Serial No': '101',
      Education: '10th',
      Occupation: 'Farmer',
    },
    {
      'Family Head': 'Ramesh Tudu',
      'House No': '52',
      'Family Mobile': '9876543210',
      Category: 'BPL',
      Religion: 'Sarna',
      'Member Name': 'Sita Tudu',
      'Odia Name': 'ସୀତା ଟୁଡୁ',
      Role: 'Member',
      Relation: 'Wife',
      Gender: 'Female',
      DOB: '1985-08-20',
      Age: 41,
      'Marital Status': 'Married',
      Mobile: '',
      Aadhaar: '234567890123',
      'EPIC No': 'ABC1234568',
      'Booth Serial No': '102',
      Education: '8th',
      Occupation: 'Housewife',
    },
  ]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, createStyledSheet(sampleRows), 'Members')
  XLSX.writeFile(wb, 'satsole-members-template.xlsx')
}

export async function parseMembersExcelFile(file) {
  const buffer = await file.arrayBuffer()
  const wb = XLSX.read(buffer, { type: 'array', cellDates: true })
  const firstSheet = wb.SheetNames[0]
  if (!firstSheet) return { rows: [], errors: ['No worksheet found in file.'] }
  const sheet = wb.Sheets[firstSheet]
  const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: '' })

  const rows = []
  const errors = []

  rawRows.forEach((raw, idx) => {
    const mapped = {}
    for (const [k, v] of Object.entries(raw)) {
      const alias = HEADER_ALIASES[normalizeHeaderKey(k)]
      if (alias && mapped[alias] === undefined) {
        mapped[alias] = v
      }
    }

    const name = String(mapped.name || '').trim()
    const familyHead = String(mapped.familyHead || '').trim()
    // Imported Excel rows always arrive without a Head so Admin can map or assign Head manually.
    const role = 'Member'
    const dob = parseExcelDob(mapped.dob)
    const explicitAge = Number(mapped.age)
    const computedAge = dob
      ? getMemberAge({ dob })
      : (Number.isFinite(explicitAge) && explicitAge > 0 ? Math.floor(explicitAge) : 0)

    const aadhaarDigits = normalizeAadhaar(mapped.aadhaar)
    const mobile = normalizeMobile(mapped.mobile)
    const familyMobile = normalizeMobile(mapped.familyMobile)

    if (!name) {
      errors.push(`Row ${idx + 2}: Member Name is missing (skipped).`)
      return
    }
    if (aadhaarDigits && aadhaarDigits.length !== 12) {
      errors.push(`Row ${idx + 2} (${name}): Aadhaar must be 12 digits (ignored invalid value).`)
    }

    rows.push({
      rowNumber: idx + 2,
      familyHead,
      houseNo: String(mapped.houseNo || '').trim(),
      familyMobile,
      category: String(mapped.category || 'General').trim() || 'General',
      religion: String(mapped.religion || '').trim(),
      member: {
        name,
        nameOd: String(mapped.nameOd || '').trim(),
        initials: getInitials(name),
        role,
        relation: String(mapped.relation || '').trim(),
        religion: String(mapped.religion || '').trim(),
        gender: normalizeGender(mapped.gender),
        dob,
        age: computedAge,
        marital: String(mapped.marital || '').trim(),
        mobile,
        aadhaar: aadhaarDigits.length === 12 ? aadhaarDigits : '',
        epicNo: normalizeEpicNo(mapped.epicNo),
        serialNo: String(mapped.serialNo || '').trim(),
        education: String(mapped.education || '').trim(),
        occupation: String(mapped.occupation || '').trim(),
        photoUrl: '',
        unmapped: true,
        authId: ADMIN_PASSWORD,
      },
    })
  })

  return { rows, errors }
}

export function analyzeExcelImport(rows, existingFamilies) {
  const familyKeys = new Map()
  for (const f of existingFamilies || []) {
    const key = `${String(f.headName || '').trim().toLowerCase()}||${String(f.houseNo || '').trim().toLowerCase()}`
    familyKeys.set(key, f)
    const headOnly = `${String(f.headName || '').trim().toLowerCase()}||`
    if (!familyKeys.has(headOnly)) familyKeys.set(headOnly, f)
  }

  let newMembers = 0
  let existingMembers = 0
  const newFamilyHeads = new Set()

  for (const row of rows || []) {
    const head = String(row.familyHead || '').trim().toLowerCase()
    const house = String(row.houseNo || '').trim().toLowerCase()
    const fam = head
      ? ((house ? familyKeys.get(`${head}||${house}`) : null) || familyKeys.get(`${head}||`))
      : null
    if (!fam) {
      newFamilyHeads.add(`${head}||${house}`)
      newMembers++
      continue
    }
    const dup = (fam.familyMembers || []).some(m => {
      if (row.member.aadhaar && m.aadhaar && String(m.aadhaar).trim() === row.member.aadhaar) return true
      if (row.member.epicNo && m.epicNo && String(m.epicNo).trim().toUpperCase() === row.member.epicNo) return true
      return String(m.name || '').trim().toLowerCase() === row.member.name.toLowerCase()
    })
    if (dup) existingMembers++
    else newMembers++
  }

  return {
    totalRows: (rows || []).length,
    newMembers,
    existingMembers,
    newFamilies: newFamilyHeads.size,
  }
}
