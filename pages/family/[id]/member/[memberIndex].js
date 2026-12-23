import Head from 'next/head'
import Link from 'next/link'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { fetchAllFamilies, fetchFamily, getCachedFamilySync, updateFamilyMember, deleteFamilyMember, makeMemberFamilyHead, moveMemberToFamily } from '../../../../lib/families'
import { ADMIN_PASSWORD, isAdminPassword, isAdminUnlocked, useAdminUnlocked } from '../../../../lib/admin'
import {
  GENDER_OPTIONS,
  MARITAL_OPTIONS,
  EDUCATION_OPTIONS,
  RELATION_OPTIONS,
  RELIGION_OPTIONS,
  calcAge,
  getMemberAge,
  isMinorMember,
  getInitials,
  normalizeAadhaar,
  isValidAadhaarInput,
  formatAadhaar,
  normalizeEpicNo,
  normalizeMobile,
  isValidMobileInput,
  adminInputCls,
  adminLabelCls,
} from '../../../../lib/adminCatalog'
import { AadhaarCard } from '../../../../components/AadhaarPreviewModal'
import PhotoField from '../../../../components/PhotoField'
import PinConfirmModal from '../../../../components/admin/PinConfirmModal'
import OfflineWriteNotice from '../../../../components/OfflineWriteNotice'
import { useOnlineStatus } from '../../../../lib/localCache'

const formatDobDisplay = (dob) => {
  if (!dob) return ''
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dob).trim())
  return match ? `${match[3]}/${match[2]}/${match[1]}` : String(dob)
}

const translateOption = (options, value, t) => {
  if (!value) return ''
  const found = options.find(o => o.value === value)
  return found ? t(found.en, found.od) : value
}

export default function MemberDetailPage() {
  const router = useRouter()
  const { id, memberIndex, from } = router.query
  const isOnline = useOnlineStatus()
  const adminUnlocked = useAdminUnlocked()
  const viaAdmin = adminUnlocked && (
    router.query.admin === '1' ||
    from === 'members' ||
    from === 'families' ||
    from === 'unmapping'
  )
  const [lang, setLang] = useState('en')
  const [family, setFamily] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [confirmDeleteMember, setConfirmDeleteMember] = useState(false)
  const [saving, setSaving] = useState(false)
  const [allFamilies, setAllFamilies] = useState([])
  const [formError, setFormError] = useState('')
  const [form, setForm] = useState({
    name: '',
    nameOd: '',
    mobile: '',
    aadhaar: '',
    epicNo: '',
    serialNo: '',
    photoUrl: '',
    dob: '',
    gender: '',
    marital: '',
    relation: '',
    religion: '',
    education: '',
    occupation: '',
    role: 'Member',
    targetFamilyId: '',
    authId: '',
  })

  const t = (en, od) => (lang === 'en' ? en : od)

  useEffect(() => {
    const saved = sessionStorage.getItem('lang')
    if (saved) setLang(saved)
  }, [])

  useEffect(() => {
    if (!id) return
    let active = true
    const cached = getCachedFamilySync(id)
    if (cached) {
      setFamily(cached)
      setLoading(false)
    }
    fetchFamily(id)
      .then(data => {
        if (active && data) setFamily(data)
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [id])

  const idx = Number(memberIndex)
  const member =
    family && Number.isInteger(idx) && idx >= 0 && Array.isArray(family.familyMembers)
      ? family.familyMembers[idx] || null
      : null

  const adminFlag = router.query.admin === '1' && adminUnlocked
  const familyParams = new URLSearchParams()
  if (from) familyParams.set('from', String(from))
  if (adminFlag) familyParams.set('admin', '1')
  const familyQs = familyParams.toString()

  const backHref =
    from === 'unmapping'
      ? '/admin/unmapping'
      : from === 'members'
        ? '/admin/members'
        : from === 'people'
          ? `/people${adminFlag ? '?admin=1' : ''}`
          : id
            ? `/family/${id}${familyQs ? `?${familyQs}` : ''}`
            : '/families'

  const familyHref = id ? `/family/${id}${familyQs ? `?${familyQs}` : ''}` : '/families'

  const startEdit = () => {
    if (!member) return
    setForm({
      name: member.name || '',
      nameOd: member.nameOd || '',
      mobile: normalizeMobile(member.mobile || (member.role === 'Head' ? family.mobile : '')),
      aadhaar: normalizeAadhaar(member.aadhaar || ''),
      epicNo: normalizeEpicNo(member.epicNo || ''),
      serialNo: member.serialNo || (member.role === 'Head' ? family.serialNo || '' : ''),
      photoUrl: member.photoUrl || '',
      dob: member.dob || '',
      gender: member.gender || '',
      marital: member.marital || '',
      relation: member.relation || '',
      religion: member.religion || family.religion || '',
      education: member.education || '',
      occupation: member.occupation || '',
      role: member.role || 'Member',
      targetFamilyId: id || '',
      authId: member.authId || (isAdminUnlocked() ? ADMIN_PASSWORD : ''),
    })
    if (allFamilies.length === 0) {
      fetchAllFamilies().then(setAllFamilies).catch(() => {})
    }
    setFormError('')
    setEditing(true)
  }

  const handleMakeHead = async () => {
    if (!member || !id || idx < 0) return
    if (!isAdminPassword(form.authId)) {
      setFormError(t('Enter valid Authorization ID (54557735 is required).', 'ଦୟାକରି ସଠିକ୍ ଅଥରାଇଜେସନ୍ ID ଦିଅନ୍ତୁ।'))
      return
    }
    setFormError('')
    setSaving(true)
    try {
      const updatedFam = await makeMemberFamilyHead(id, idx)
      if (updatedFam) {
        setFamily(updatedFam)
        setForm(p => ({ ...p, role: 'Head', relation: '' }))
      }
      setEditing(false)
    } catch (err) {
      alert('Failed to update head: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    if (!member) return
    if (!isAdminPassword(form.authId)) {
      setFormError(t('Enter valid Authorization ID (54557735 is required).', 'ଦୟାକରି ସଠିକ୍ ଅଥରାଇଜେସନ୍ ID ଦିଅନ୍ତୁ।'))
      return
    }
    if (!form.name.trim()) {
      setFormError(t('Full name is required.', 'ପୂରା ନାମ ଆବଶ୍ୟକ।'))
      return
    }
    if (!isValidAadhaarInput(form.aadhaar)) {
      setFormError(t('Aadhaar number must be 12 digits.', 'ଆଧାର ନମ୍ବର ୧୨ ଅଙ୍କର ହେବା ଆବଶ୍ୟକ।'))
      return
    }
    if (!isValidMobileInput(form.mobile)) {
      setFormError(t('Mobile number must be 10 digits.', 'ମୋବାଇଲ ନମ୍ବର ୧୦ ଅଙ୍କର ହେବା ଆବଶ୍ୟକ।'))
      return
    }
    setFormError('')
    setSaving(true)
    try {
      const mobile = normalizeMobile(form.mobile)
      const updated = {
        ...member,
        name: form.name.trim(),
        nameOd: form.nameOd.trim(),
        mobile,
        initials: getInitials(form.name),
        aadhaar: normalizeAadhaar(form.aadhaar),
        epicNo: normalizeEpicNo(form.epicNo),
        serialNo: form.serialNo.trim(),
        photoUrl: (form.photoUrl || '').trim(),
        gender: form.gender,
        age: form.dob ? calcAge(form.dob) : (member.age || 0),
        dob: form.dob,
        marital: form.marital,
        relation: form.role === 'Head' ? '' : form.relation,
        religion: form.religion,
        education: form.education,
        occupation: form.occupation.trim(),
        role: form.role === 'Head' ? 'Head' : 'Member',
        unmapped: false,
        authId: form.authId.trim(),
      }
      if (form.targetFamilyId && form.targetFamilyId !== id) {
        const moved = await moveMemberToFamily(id, idx, form.targetFamilyId, updated)
        if (moved) {
          setEditing(false)
          const q = new URLSearchParams()
          if (from) q.set('from', String(from))
          if (router.query.admin === '1') q.set('admin', '1')
          const qs = q.toString()
          router.push(`/family/${form.targetFamilyId}/member/${moved.targetIndex}${qs ? `?${qs}` : ''}`)
          return
        }
      }
      await updateFamilyMember(id, member, updated)
      if (updated.role === 'Head' && member.role !== 'Head') {
        const promotedFam = await makeMemberFamilyHead(id, idx)
        if (promotedFam) {
          setFamily(promotedFam)
          setEditing(false)
          return
        }
      }
      setFamily(prev => {
        const members = [...(prev.familyMembers || [])]
        if (idx >= 0 && idx < members.length) members[idx] = updated
        const headChanged = updated.role === 'Head'
        return {
          ...prev,
          familyMembers: members,
          headName: headChanged ? updated.name : prev.headName,
          head: headChanged ? updated.name : prev.head,
          mobile: headChanged ? mobile : prev.mobile,
          religion: headChanged ? updated.religion : prev.religion,
          serialNo: headChanged ? updated.serialNo : prev.serialNo,
        }
      })
      setEditing(false)
    } catch (err) {
      alert('Failed to update: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const canDeleteMember = Boolean(member) && (member.role !== 'Head' || (family?.familyMembers || []).length <= 1)

  const handleDelete = async () => {
    if (!member) return
    if (!canDeleteMember) {
      alert(t('Assign another family member as Head first before deleting the Head.', 'ମୁଖିଆଙ୍କୁ ହଟାଇବା ପୂର୍ବରୁ ଅନ୍ୟ ଜଣେ ସଦସ୍ୟଙ୍କୁ ମୁଖିଆ କରନ୍ତୁ।'))
      setConfirmDeleteMember(false)
      return
    }
    setSaving(true)
    try {
      await deleteFamilyMember(id, member, idx)
      setConfirmDeleteMember(false)
      router.push(backHref)
    } catch (err) {
      alert('Failed to delete: ' + err.message)
      setSaving(false)
    }
  }

  if (!family || !member) {
    return (
      <div className="min-h-screen bg-green-50 flex items-center justify-center px-4">
        <div className="text-center space-y-3">
          <p className="text-gray-400 text-sm">
            {loading ? t('Loading...', 'ଲୋଡ୍ ହେଉଛି...') : t('Member not found', 'ସଦସ୍ୟ ମିଳିଲେ ନାହିଁ')}
          </p>
          {!loading && (
            <Link href={backHref} className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline">
              <span className="material-icons-outlined text-base">arrow_back</span>
              {t('Go Back', 'ଫେରନ୍ତୁ')}
            </Link>
          )}
        </div>
      </div>
    )
  }

  const minor = isMinorMember(member)
  const displayAge = getMemberAge(member)
  const displayMobile = member.mobile || (member.role === 'Head' ? family.mobile : '')
  const displayReligion = member.religion || family.religion || ''
  const displaySerialNo = minor ? t('Minor', 'ନାବାଳକ') : (member.serialNo || (member.role === 'Head' ? family.serialNo : ''))
  const displayEpicNo = minor ? t('Minor', 'ନାବାଳକ') : (member.epicNo || '')

  const aadhaarCardMember = {
    id: `${id}-${idx}`,
    name: member.name,
    nameOd: member.nameOd || '',
    dob: formatDobDisplay(member.dob),
    gender: member.gender,
    fatherName: member.role === 'Head' ? '' : family.headName,
    aadhaarNumber: member.aadhaar || '',
    epicNo: displayEpicNo,
    photoUrl: member.photoUrl,
  }

  const detailRows = [
    { label: t('Family', 'ପରିବାର'), value: family.headName, sub: family.mobile || undefined, href: familyHref },
    { label: t('House No.', 'ଘର ନଂ'), value: family.houseNo || '—', mono: true },
    { label: t('Booth Serial No.', 'ବୁଥ୍ କ୍ରମିକ ନଂ'), value: displaySerialNo || '—', mono: true },
    displayMobile ? { label: t('Mobile Number', 'ମୋବାଇଲ ନମ୍ବର'), value: displayMobile, mono: true } : null,
    member.aadhaar ? { label: t('Aadhaar Number', 'ଆଧାର ନମ୍ବର'), value: formatAadhaar(member.aadhaar), mono: true } : null,
    displayEpicNo ? { label: t('Voter EPIC Number', 'ଭୋଟର EPIC ନମ୍ବର'), value: displayEpicNo, mono: true } : null,
    member.relation ? { label: t('Relation with Head', 'ମୁଖିଆଙ୍କ ସହ ସମ୍ପର୍କ'), value: translateOption(RELATION_OPTIONS, member.relation, t) } : null,
    displayReligion ? { label: t('Religion', 'ଧର୍ମ'), value: translateOption(RELIGION_OPTIONS, displayReligion, t) } : null,
    member.gender ? { label: t('Gender', 'ଲିଙ୍ଗ'), value: translateOption(GENDER_OPTIONS, member.gender, t) } : null,
    displayAge !== null ? { label: t('Age', 'ବୟସ'), value: `${displayAge} ${t('years', 'ବର୍ଷ')}` } : null,
    member.dob ? { label: t('Date of Birth', 'ଜନ୍ମ ତାରିଖ'), value: member.dob } : null,
    member.marital ? { label: t('Marital Status', 'ବିବାହ ସ୍ଥିତି'), value: translateOption(MARITAL_OPTIONS, member.marital, t) } : null,
    member.education && member.education !== 'None'
      ? { label: t('Education', 'ଶିକ୍ଷା'), value: translateOption(EDUCATION_OPTIONS, member.education, t) }
      : null,
    member.occupation && member.occupation !== 'None'
      ? { label: t('Occupation', 'ବୃତ୍ତି'), value: t(member.occupation, member.occupation === 'Farmer' ? 'ଚାଷୀ' : member.occupation) }
      : null,
  ].filter(Boolean)

  return (
    <div className="min-h-screen bg-green-50">
      <Head>
        <title>{member.name} — San Satsole</title>
      </Head>

      <div className="bg-emerald-800 text-white border-b border-emerald-700/60 px-4 py-3 shadow-sm sticky top-0 z-30">
        <div className="max-w-md mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link href={backHref} className="text-emerald-100 hover:text-white shrink-0" aria-label={t('Back', 'ଫେରନ୍ତୁ')}>
              <span className="material-icons-outlined text-2xl">arrow_back</span>
            </Link>
            <h1 className="text-lg font-bold text-white truncate">{t('Member Details', 'ସଦସ୍ୟ ବିବରଣୀ')}</h1>
          </div>
          {viaAdmin && (!editing ? (
            <button
              type="button"
              onClick={startEdit}
              className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-emerald-800 text-xs font-bold hover:bg-emerald-50 transition-colors shadow-sm"
            >
              <span className="material-icons-outlined text-sm">edit</span>
              {t('Edit', 'ସମ୍ପାଦନା')}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleUpdate}
              disabled={!isOnline || saving}
              className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-emerald-800 text-xs font-bold hover:bg-emerald-50 transition-colors shadow-sm disabled:opacity-50"
            >
              <span className="material-icons-outlined text-sm">save</span>
              {saving ? t('Saving...', 'ସେଭ୍ ହେଉଛି...') : t('Update', 'ଅପଡେଟ୍')}
            </button>
          ))}
        </div>
      </div>

      <main className="max-w-md mx-auto px-4 pt-4 pb-10 space-y-4">
        {viaAdmin && <OfflineWriteNotice t={t} />}
        <AadhaarCard member={aadhaarCardMember} />

        {!(viaAdmin && editing) ? (
          <>
            <section className="bg-white rounded-2xl border border-gray-100 shadow-sm divide-y divide-gray-100">
              {detailRows.map((row, i) => (
                <div key={i} className="px-4 py-3 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{row.label}</span>
                  {row.href ? (
                    <Link href={row.href} className="text-sm font-bold text-emerald-700 hover:underline text-right">
                      {row.value}
                      {row.sub && <span className="block text-[10px] font-mono text-gray-400">{row.sub}</span>}
                    </Link>
                  ) : (
                    <span className={`text-sm font-bold text-gray-800 text-right ${row.mono ? 'font-mono tracking-wider' : ''}`}>{row.value}</span>
                  )}
                </div>
              ))}
            </section>
            {viaAdmin && canDeleteMember && (
              <button
                type="button"
                onClick={() => setConfirmDeleteMember(true)}
                disabled={!isOnline || saving}
                className="w-full py-2.5 border border-red-200 bg-white text-red-600 font-semibold text-sm rounded-xl hover:bg-red-50 transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-sm"
              >
                <span className="material-icons-outlined text-base">delete</span>
                {t('Delete Member', 'ସଦସ୍ୟ ହଟାନ୍ତୁ')}
              </button>
            )}
          </>
        ) : (
          <form id="edit-member-form" onSubmit={handleUpdate} className="bg-white rounded-2xl border border-emerald-100 shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-gray-800">{t('Edit Member', 'ସଦସ୍ୟ ସମ୍ପାଦନା')}</h3>
              <button type="button" onClick={() => setEditing(false)} className="text-gray-400 hover:text-gray-600">
                <span className="material-icons-outlined text-xl">close</span>
              </button>
            </div>

            {formError && (
              <p role="alert" className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {formError}
              </p>
            )}

            <div>
              <label className={adminLabelCls}>{t('Authorization ID', 'ଅଥରାଇଜେସନ୍ ID')}</label>
              <input
                type="password"
                inputMode="numeric"
                value={form.authId}
                onChange={e => setForm(p => ({ ...p, authId: e.target.value }))}
                placeholder={t('Enter authorization ID', 'ଅଥରାଇଜେସନ୍ ID ଦିଅନ୍ତୁ')}
                className={adminInputCls}
              />
              {form.authId && !isAdminPassword(form.authId) && (
                <p className="text-[10px] text-red-500 mt-1">{t('Invalid authorization ID', 'ଅବୈଧ ଅଥରାଇଜେସନ୍ ID')}</p>
              )}
            </div>

            <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3 space-y-2.5">
              <div>
                <label className={adminLabelCls}>{t('Map to Family (Head)', 'ପରିବାର (ମୁଖିଆ) ସହ ଯୋଡନ୍ତୁ')}</label>
                <select
                  value={form.targetFamilyId}
                  onChange={e => setForm(p => ({ ...p, targetFamilyId: e.target.value }))}
                  className={adminInputCls}
                >
                  <option value={id}>{family.headName}{family.houseNo ? ` (${t('House', 'ଘର')} ${family.houseNo})` : ''}</option>
                  {allFamilies
                    .filter(f => f.id !== id)
                    .map(f => (
                      <option key={f.id} value={f.id}>
                        {f.headName}{f.houseNo ? ` (${t('House', 'ଘର')} ${f.houseNo})` : ''}
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex-1">
                  <label className={adminLabelCls}>{t('Role in Family', 'ପରିବାରରେ ଭୂମିକା')}</label>
                  <select
                    value={form.role}
                    onChange={e => setForm(p => ({ ...p, role: e.target.value }))}
                    className={adminInputCls}
                  >
                    <option value="Member">{t('Member', 'ସଦସ୍ୟ')}</option>
                    <option value="Head">{t('Head', 'ମୁଖିଆ')}</option>
                  </select>
                </div>
                {member.role !== 'Head' && (
                  <button
                    type="button"
                    onClick={handleMakeHead}
                    disabled={!isOnline || saving}
                    className="mt-5 shrink-0 px-3 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50"
                  >
                    {t('Make Head', 'ମୁଖିଆ କରନ୍ତୁ')}
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className={adminLabelCls}>{t('Full Name', 'ପୂରା ନାମ')}</label>
              <input
                value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                required
                placeholder={t('Enter full name', 'ପୂରା ନାମ ଦିଅନ୍ତୁ')}
                className={adminInputCls}
              />
            </div>

            <div>
              <label className={adminLabelCls}>{t('Odia Name (Optional)', 'ଓଡ଼ିଆ ନାମ (ଇଚ୍ଛାଧୀନ)')}</label>
              <input
                value={form.nameOd}
                onChange={e => setForm(p => ({ ...p, nameOd: e.target.value }))}
                placeholder={t('Auto-translated if left blank', 'ଖାଲି ରହିଲେ ସ୍ୱୟଂଚାଳିତ ଓଡ଼ିଆ ହେବ')}
                className={adminInputCls}
              />
            </div>

            <div>
              <label className={adminLabelCls}>{t('Mobile Number', 'ମୋବାଇଲ ନମ୍ବର')}</label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={form.mobile}
                onChange={e => setForm(p => ({ ...p, mobile: normalizeMobile(e.target.value) }))}
                placeholder={t('10-digit mobile number (optional)', '୧୦-ଅଙ୍କ ବିଶିଷ୍ଟ ମୋବାଇଲ ନମ୍ବର')}
                className={`${adminInputCls} tracking-wider`}
              />
              {!isValidMobileInput(form.mobile) && (
                <p className="text-[10px] text-red-500 mt-1">{t('Mobile number must be 10 digits', 'ମୋବାଇଲ ନମ୍ବର ୧୦ ଅଙ୍କର ହେବା ଆବଶ୍ୟକ')}</p>
              )}
            </div>

            <div>
              <label className={adminLabelCls}>{t('Photo', 'ଫଟୋ')}</label>
              <div className="mt-1">
                <PhotoField value={form.photoUrl} onChange={v => setForm(p => ({ ...p, photoUrl: v }))} t={t} />
              </div>
            </div>

            <div>
              <label className={adminLabelCls}>{t('Aadhaar Number', 'ଆଧାର ନମ୍ବର')}</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={12}
                value={form.aadhaar}
                onChange={e => setForm(p => ({ ...p, aadhaar: normalizeAadhaar(e.target.value) }))}
                placeholder={t('12-digit Aadhaar number (optional)', '୧୨-ଅଙ୍କ ବିଶିଷ୍ଟ ଆଧାର ନମ୍ବର')}
                className={`${adminInputCls} tracking-wider`}
              />
              {!isValidAadhaarInput(form.aadhaar) && (
                <p className="text-[10px] text-red-500 mt-1">{t('Aadhaar number must be 12 digits', 'ଆଧାର ନମ୍ବର ୧୨ ଅଙ୍କର ହେବା ଆବଶ୍ୟକ')}</p>
              )}
            </div>

            <div>
              <label className={adminLabelCls}>{t('Voter EPIC Number', 'ଭୋଟର EPIC ନମ୍ବର')}</label>
              <input
                type="text"
                maxLength={16}
                value={form.epicNo}
                onChange={e => setForm(p => ({ ...p, epicNo: normalizeEpicNo(e.target.value) }))}
                placeholder={t('e.g. ABC1234567 (optional)', 'ଯଥା ABC1234567')}
                className={`${adminInputCls} uppercase tracking-wider`}
              />
            </div>

            <div>
              <label className={adminLabelCls}>{t('Booth Serial No.', 'ବୁଥ୍ କ୍ରମିକ ନଂ')}</label>
              <input
                type="text"
                value={form.serialNo}
                onChange={e => setForm(p => ({ ...p, serialNo: e.target.value }))}
                placeholder={t('Booth list serial number (optional)', 'ବୁଥ୍ ତାଲିକା କ୍ରମିକ ନମ୍ବର (ଇଚ୍ଛାଧୀନ)')}
                className={adminInputCls}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={adminLabelCls}>{t('Date of Birth', 'ଜନ୍ମ ତାରିଖ')}</label>
                <input
                  type="date"
                  value={form.dob}
                  onChange={e => setForm(p => ({ ...p, dob: e.target.value }))}
                  className={adminInputCls}
                />
              </div>
              <div>
                <label className={adminLabelCls}>{t('Gender', 'ଲିଙ୍ଗ')}</label>
                <select
                  value={form.gender}
                  onChange={e => setForm(p => ({ ...p, gender: e.target.value }))}
                  className={adminInputCls}
                >
                  <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
                  {GENDER_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={adminLabelCls}>{t('Marital Status', 'ବିବାହ ସ୍ଥିତି')}</label>
                <select
                  value={form.marital}
                  onChange={e => setForm(p => ({ ...p, marital: e.target.value }))}
                  className={adminInputCls}
                >
                  <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
                  {MARITAL_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={adminLabelCls}>{t('Relation with Head', 'ମୁଖିଆଙ୍କ ସହ ସମ୍ପର୍କ')}</label>
                <select
                  value={form.relation}
                  onChange={e => setForm(p => ({ ...p, relation: e.target.value }))}
                  className={adminInputCls}
                >
                  <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
                  {RELATION_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className={adminLabelCls}>{t('Religion', 'ଧର୍ମ')}</label>
              <select
                value={form.religion}
                onChange={e => setForm(p => ({ ...p, religion: e.target.value }))}
                className={adminInputCls}
              >
                <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
                {RELIGION_OPTIONS.map(o => (
                  <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={adminLabelCls}>{t('Education', 'ଶିକ୍ଷା')}</label>
                <select
                  value={form.education}
                  onChange={e => setForm(p => ({ ...p, education: e.target.value }))}
                  className={adminInputCls}
                >
                  <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
                  {EDUCATION_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={adminLabelCls}>{t('Occupation', 'ବୃତ୍ତି')}</label>
                <input
                  value={form.occupation}
                  onChange={e => setForm(p => ({ ...p, occupation: e.target.value }))}
                  placeholder={t('Enter occupation', 'ବୃତ୍ତି ଦିଅନ୍ତୁ')}
                  className={adminInputCls}
                />
              </div>
            </div>

            <div className="pt-2 flex gap-3">
              {canDeleteMember && (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteMember(true)}
                  disabled={!isOnline || saving}
                  className="flex-1 py-2.5 border border-red-200 text-red-600 font-semibold text-sm rounded-xl hover:bg-red-50 transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  <span className="material-icons-outlined text-base">delete</span>
                  {t('Delete', 'ହଟାନ୍ତୁ')}
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="flex-1 py-2.5 border border-gray-200 text-gray-600 font-semibold text-sm rounded-xl hover:bg-gray-50 transition-colors"
              >
                {t('Cancel', 'ବାତିଲ')}
              </button>
              <button
                type="submit"
                disabled={!isOnline || saving || !form.name.trim() || !isAdminPassword(form.authId) || !isValidAadhaarInput(form.aadhaar) || !isValidMobileInput(form.mobile)}
                className="flex-1 py-2.5 bg-emerald-700 text-white font-semibold text-sm rounded-xl hover:bg-emerald-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                <span className="material-icons-outlined text-base">save</span>
                {saving ? t('Saving...', 'ସେଭ୍ ହେଉଛି...') : t('Update', 'ଅପଡେଟ୍')}
              </button>
            </div>
          </form>
        )}
      </main>

      <PinConfirmModal
        open={confirmDeleteMember}
        title={t('Delete Member', 'ସଦସ୍ୟ ହଟାନ୍ତୁ')}
        message={t(
          `Remove "${member.name}" permanently? Enter Admin PIN to confirm.`,
          `"${member.name}" ଙ୍କୁ ସ୍ଥାୟୀ ଭାବରେ ହଟାଇବେ କି? ନିଶ୍ଚିତ କରିବାକୁ ଆଡମିନ୍ PIN ଦିଅନ୍ତୁ।`
        )}
        confirmLabel={t('Delete Member', 'ହଟାନ୍ତୁ')}
        loading={saving}
        t={t}
        onCancel={() => setConfirmDeleteMember(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
