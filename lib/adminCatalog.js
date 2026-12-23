import { ADMIN_PASSWORD } from './admin'

export const memberCountOf = (family) =>
  family.stats?.members ?? (Array.isArray(family.familyMembers) ? family.familyMembers.length : 0)

export const getMemberAge = (member) => {
  if (member?.dob) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(member.dob).trim())
    if (match) {
      const now = new Date()
      let age = now.getFullYear() - Number(match[1])
      const mDiff = (now.getMonth() + 1) - Number(match[2])
      if (mDiff < 0 || (mDiff === 0 && now.getDate() < Number(match[3]))) age--
      return Math.max(0, age)
    }
    const diff = Date.now() - new Date(member.dob).getTime()
    if (Number.isFinite(diff)) return Math.max(0, Math.floor(diff / 31557600000))
  }
  const numAge = typeof member?.age === 'number' ? member.age : Number(member?.age)
  return Number.isFinite(numAge) && numAge > 0 ? numAge : null
}

export const isMinorMember = (member) => {
  const age = getMemberAge(member)
  return age !== null && age < 18
}

export const calcAge = (dob) => getMemberAge({ dob }) ?? 0

export const normalizeAadhaar = (value) =>
  String(value || '').replace(/\D/g, '').slice(0, 12)

export const normalizeMobile = (value) => {
  const digits = String(value || '').replace(/\D/g, '')
  if (digits.length > 10 && digits.startsWith('91')) return digits.slice(2, 12)
  return digits.slice(0, 10)
}

export const isValidMobileInput = (value) => {
  const digits = normalizeMobile(value)
  return digits.length === 0 || digits.length === 10
}

export const isValidAadhaarInput = (value) => {
  const digits = normalizeAadhaar(value)
  return digits.length === 0 || digits.length === 12
}

export const formatAadhaar = (value) => {
  const digits = normalizeAadhaar(value)
  if (!digits) return ''
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ')
}

export const normalizeEpicNo = (value) =>
  String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16)

export function compressImageToDataUrl(file, maxDim = 240, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Invalid image'))
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(String(reader.result || ''))
          return
        }
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
  })
}

export const getInitials = (name) =>
  String(name || '?')
    .trim()
    .split(/\s+/)
    .map(n => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

export const GENDER_OPTIONS = [
  { value: 'Male', en: 'Male', od: 'ପୁରୁଷ' },
  { value: 'Female', en: 'Female', od: 'ମହିଳା' },
  { value: 'Third Gender', en: 'Third Gender', od: 'ତୃତୀୟ ଲିଙ୍ଗ' },
]

export const MARITAL_OPTIONS = [
  { value: 'Married', en: 'Married', od: 'ବିବାହିତ' },
  { value: 'Unmarried', en: 'Unmarried', od: 'ଅବିବାହିତ' },
  { value: 'Widowed', en: 'Widowed', od: 'ବିଧବା/ବିଧୁର' },
]

export const FAMILY_CATEGORY_OPTIONS = [
  { value: 'BPL', en: 'BPL', od: 'BPL' },
  { value: 'APL', en: 'APL', od: 'APL' },
  { value: 'Single Mother', en: 'Single Mother', od: 'ଏକକ ମାତା' },
  { value: 'General', en: 'General', od: 'ସାଧାରଣ' },
]

export const EDUCATION_OPTIONS = [
  { value: 'None', en: 'None', od: 'ନାହିଁ' },
  { value: '5th', en: '5th', od: '5th' },
  { value: '7th', en: '7th', od: '7th' },
  { value: '8th', en: '8th', od: '8th' },
  { value: '9th', en: '9th', od: '9th' },
  { value: '10th', en: '10th', od: '10th' },
  { value: '11th', en: '11th', od: '11th' },
  { value: '12th', en: '12th', od: '12th' },
  { value: 'Graduate', en: 'Graduate', od: 'ସ୍ନାତକ' },
  { value: 'Post Graduate', en: 'Post Graduate', od: 'ସ୍ନାତକୋତ୍ତର' },
]

export const RELATION_OPTIONS = [
  { value: 'Father', en: 'Father (ବାପା)', od: 'ବାପା' },
  { value: 'Mother', en: 'Mother (ମା)', od: 'ମା' },
  { value: 'Son', en: 'Son (ପୁଅ)', od: 'ପୁଅ' },
  { value: 'Daughter', en: 'Daughter (ଝିଅ)', od: 'ଝିଅ' },
  { value: 'Wife', en: 'Wife (ସ୍ତ୍ରୀ)', od: 'ସ୍ତ୍ରୀ' },
  { value: 'Daughter-in-law', en: 'Daughter-in-law (ବୋହୁ)', od: 'ବୋହୁ' },
  { value: 'Grandson', en: 'Grandson (ନାତି)', od: 'ନାତି' },
  { value: 'Granddaughter', en: 'Granddaughter (ନାତୁଣୀ)', od: 'ନାତୁଣୀ' },
]

export const RELIGION_OPTIONS = [
  { value: 'Sarna', en: 'Sarna', od: 'ସାରନା' },
  { value: 'Hindu', en: 'Hindu', od: 'ହିନ୍ଦୁ' },
  { value: 'Christian', en: 'Christian', od: 'ଖ୍ରୀଷ୍ଟିଆନ' },
  { value: 'Muslim', en: 'Muslim', od: 'ମୁସଲିମ' },
  { value: 'Other', en: 'Other', od: 'ଅନ୍ୟ' },
]

export const MEMBER_CATEGORY_RULES = [
  { id: 'Students', en: 'Students', od: 'ଛାତ୍ରଛାତ୍ରୀ', match: m => /student/i.test(m.occupation || '') },
  { id: 'Farmers', en: 'Farmers', od: 'ଚାଷୀ', match: m => /farmer/i.test(m.occupation || '') },
  {
    id: 'Workers / Employees',
    en: 'Workers / Employees',
    od: 'କର୍ମଚାରୀ / ଶ୍ରମିକ',
    match: m => {
      const occ = (m.occupation || '').trim()
      return Boolean(occ) && !/student|housewife|retired|farmer|none/i.test(occ)
    },
  },
  { id: 'Housewives', en: 'Housewives', od: 'ଗୃହିଣୀ', match: m => /housewife/i.test(m.occupation || '') },
  { id: 'Retired', en: 'Retired', od: 'ଅବସରପ୍ରାପ୍ତ', match: m => /retired/i.test(m.occupation || '') },
]

export function getFamilyCategory(family) {
  const tags = Array.isArray(family.tags) ? family.tags.filter(Boolean) : []
  if (tags.includes('BPL')) return 'BPL'
  if (tags.includes('APL')) return 'APL'
  return tags[0] || 'General'
}

export function getMemberCategory(member) {
  for (const rule of MEMBER_CATEGORY_RULES) {
    if (rule.match(member)) return rule.id
  }
  return member.role === 'Head' ? 'Family Heads' : 'Others'
}

export function translateCategory(cat, t) {
  const rule = MEMBER_CATEGORY_RULES.find(r => r.id === cat)
  if (rule) return t(rule.en, rule.od)
  if (cat === 'Family Heads') return t('Family Heads', 'ପରିବାର ମୁଖ୍ୟ')
  if (cat === 'Others') return t('Others', 'ଅନ୍ୟାନ୍ୟ')
  if (cat === 'General') return t('General', 'ସାଧାରଣ')
  if (cat === 'Single Mother') return t('Single Mother', 'ଏକକ ମାତା')
  return cat
}

export function buildNewFamilyData(form) {
  const headName = form.name.trim()
  const mobile = normalizeMobile(form.mobile)
  const religion = (form.religion || '').trim()
  return {
    headName,
    mobile,
    houseNo: (form.houseNo || '').trim(),
    serialNo: (form.serialNo || '').trim(),
    religion,
    head: headName,
    authId: ADMIN_PASSWORD,
    tags: form.category && form.category !== 'General' ? [form.category] : [],
    address: 'San Satsole, Karakachia, Khunta, Mayurbhanj',
    familyId: '#SS-FAM-' + Math.floor(1000 + Math.random() * 9000),
    stats: {
      members: 1,
      male: form.gender === 'Male' ? 1 : 0,
      female: form.gender === 'Female' ? 1 : 0,
      third: form.gender === 'Third Gender' ? 1 : 0,
      avgAge: 0,
    },
    familyMembers: [{
      name: headName,
      nameOd: (form.nameOd || '').trim(),
      initials: getInitials(headName),
      role: 'Head',
      mobile,
      religion,
      gender: form.gender,
      age: 0,
      marital: form.marriage || 'Unmarried',
      education: form.education,
      occupation: form.occupation.trim(),
      aadhaar: normalizeAadhaar(form.aadhaar),
      epicNo: normalizeEpicNo(form.epicNo),
      serialNo: (form.serialNo || '').trim(),
      photoUrl: (form.photoUrl || '').trim(),
    }],
  }
}

export function buildNewMemberData(form) {
  return {
    name: form.name.trim(),
    nameOd: (form.nameOd || '').trim(),
    initials: getInitials(form.name),
    role: 'Member',
    mobile: normalizeMobile(form.mobile),
    religion: (form.religion || '').trim(),
    gender: form.gender,
    age: calcAge(form.dob),
    dob: form.dob,
    marital: form.marital,
    relation: form.relation,
    education: form.education,
    occupation: form.occupation.trim(),
    aadhaar: normalizeAadhaar(form.aadhaar),
    epicNo: normalizeEpicNo(form.epicNo),
    serialNo: (form.serialNo || '').trim(),
    photoUrl: (form.photoUrl || '').trim(),
    authId: ADMIN_PASSWORD,
  }
}

export const adminInputCls =
  'w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent'
export const adminLabelCls = 'text-xs font-semibold text-gray-500 uppercase tracking-wide'
