import Head from 'next/head'
import Link from 'next/link'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { fetchFamily, getCachedFamilySync, addFamilyMember, updateFamilyDetails, deleteFamily } from '../../lib/families'
import { ADMIN_PASSWORD, isAdminPassword, isAdminUnlocked, useAdminUnlocked } from '../../lib/admin'
import { useOnlineStatus } from '../../lib/localCache'
import PinConfirmModal from '../../components/admin/PinConfirmModal'
import OfflineWriteNotice from '../../components/OfflineWriteNotice'
import { getMemberCardTheme } from '../../components/cardStyles'
import MemberAvatar from '../../components/MemberAvatar'
import PhotoField from '../../components/PhotoField'
import { FAMILY_CATEGORY_OPTIONS, RELATION_OPTIONS, RELIGION_OPTIONS, getFamilyCategory, isMinorMember, normalizeAadhaar, isValidAadhaarInput, formatAadhaar, normalizeEpicNo, normalizeMobile, isValidMobileInput } from '../../lib/adminCatalog'

export default function FamilyDetail() {
  const router = useRouter()
  const { id } = router.query
  const isOnline = useOnlineStatus()
  const adminUnlocked = useAdminUnlocked()
  const viaAdmin = adminUnlocked && (
    router.query.admin === '1' ||
    router.query.add === '1' ||
    router.query.from === 'families' ||
    router.query.from === 'members'
  )
  const [lang, setLang] = useState('en')
  const [family, setFamily] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingFamily, setEditingFamily] = useState(false)
  const [confirmDeleteFamily, setConfirmDeleteFamily] = useState(false)
  const [familyFormError, setFamilyFormError] = useState('')
  const [familyForm, setFamilyForm] = useState({ headName: '', mobile: '', houseNo: '', serialNo: '', religion: '', address: '', category: '', authId: '' })
  const [saving, setSaving] = useState(false)
  const [memberForm, setMemberForm] = useState({ name: '', nameOd: '', mobile: '', aadhaar: '', epicNo: '', serialNo: '', photoUrl: '', gender: '', marital: '', relation: '', religion: '', education: '', occupation: '', dob: '', authId: '' })
  const t = (en, od) => lang === 'en' ? en : od
  const calcAge = (dob) => {
    if (!dob) return 0
    const diff = Date.now() - new Date(dob).getTime()
    return Math.floor(diff / 31557600000)
  }

  useEffect(() => {
    if (!id) return
    const cached = getCachedFamilySync(id)
    if (cached) {
      setFamily(cached)
      setLoading(false)
    }
    fetchFamily(id).then(data => {
      if (data) setFamily(data)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    const saved = sessionStorage.getItem('lang')
    if (saved) setLang(saved)
  }, [])

  // Opened from Admin → Add Member: open the form pre-authorized.
  useEffect(() => {
    if (router.query.add === '1' && isAdminUnlocked()) {
      setShowForm(true)
      setMemberForm(prev => ({ ...prev, authId: ADMIN_PASSWORD }))
    }
  }, [router.query.add, adminUnlocked])

  const resetMemberForm = () => {
    setMemberForm({
      name: '',
      nameOd: '',
      mobile: '',
      aadhaar: '',
      epicNo: '',
      serialNo: '',
      photoUrl: '',
      gender: '',
      marital: '',
      relation: '',
      religion: '',
      education: '',
      occupation: '',
      dob: '',
      authId: router.query.add === '1' ? ADMIN_PASSWORD : ''
    })
    setShowForm(false)
  }

  const genderStatKey = (gender) =>
    gender === 'Male' ? 'male' : gender === 'Female' ? 'female' : gender === 'Third Gender' ? 'third' : null

  const startEditFamily = () => {
    if (!family) return
    setFamilyForm({
      headName: family.headName || '',
      mobile: family.mobile || '',
      houseNo: family.houseNo || '',
      serialNo: family.serialNo || '',
      religion: family.religion || '',
      address: family.address || '',
      category: getFamilyCategory(family),
      authId: isAdminUnlocked() ? ADMIN_PASSWORD : ''
    })
    setFamilyFormError('')
    setEditingFamily(true)
  }

  const handleUpdateFamily = async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    if (!isAdminPassword(familyForm.authId)) {
      setFamilyFormError(t('Enter valid Authorization ID (54557735 is required).', 'ଦୟାକରି ସଠିକ୍ ଅଥରାଇଜେସନ୍ ID ଦିଅନ୍ତୁ।'))
      return
    }
    if (!familyForm.headName.trim()) {
      setFamilyFormError(t('Head of family name is required.', 'ପରିବାର ମୁଖ୍ୟଙ୍କ ନାମ ଆବଶ୍ୟକ।'))
      return
    }
    if (!isValidMobileInput(familyForm.mobile)) {
      setFamilyFormError(t('Mobile number must be 10 digits.', 'ମୋବାଇଲ ନମ୍ବର ୧୦ ଅଙ୍କର ହେବା ଆବଶ୍ୟକ।'))
      return
    }
    setFamilyFormError('')
    setSaving(true)
    try {
      const headName = familyForm.headName.trim()
      const mobile = normalizeMobile(familyForm.mobile)
      const houseNo = familyForm.houseNo.trim()
      const serialNo = familyForm.serialNo.trim()
      const religion = familyForm.religion
      const address = familyForm.address.trim()
      const tags = familyForm.category && familyForm.category !== 'General' ? [familyForm.category] : []
      await updateFamilyDetails(id, { headName, mobile, houseNo, serialNo, religion, address, tags })
      setFamily(prev => {
        const members = [...(prev.familyMembers || [])]
        const headIdx = members.findIndex(m => m.role === 'Head')
        if (headIdx !== -1) {
          members[headIdx] = {
            ...members[headIdx],
            name: headName,
            mobile,
            religion,
            serialNo,
            initials: headName.split(/\s+/).filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase()
          }
        }
        return { ...prev, headName, head: headName, mobile, houseNo, serialNo, religion, address, tags, familyMembers: members }
      })
      setEditingFamily(false)
    } catch (e) {
      alert('Failed to update family: ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteFamily = async () => {
    if (!id) return
    setSaving(true)
    try {
      await deleteFamily(id)
      setConfirmDeleteFamily(false)
      if (router.query.from === 'members') router.push('/admin/members')
      else if (router.query.from === 'families' || router.query.add === '1') router.push('/admin/families')
      else router.push(`/families${viaAdmin ? '?admin=1' : ''}`)
    } catch (e) {
      alert('Failed to delete family: ' + e.message)
      setSaving(false)
    }
  }

  const handleAddMember = async () => {
    if (!memberForm.name.trim() || !isValidAadhaarInput(memberForm.aadhaar) || !isValidMobileInput(memberForm.mobile)) return
    setSaving(true)
    try {
      const member = {
        name: memberForm.name.trim(),
        nameOd: memberForm.nameOd.trim(),
        mobile: normalizeMobile(memberForm.mobile),
        initials: memberForm.name.trim().split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase(),
        aadhaar: normalizeAadhaar(memberForm.aadhaar),
        epicNo: normalizeEpicNo(memberForm.epicNo),
        serialNo: memberForm.serialNo.trim(),
        photoUrl: (memberForm.photoUrl || '').trim(),
        role: 'Member',
        gender: memberForm.gender,
        age: calcAge(memberForm.dob),
        dob: memberForm.dob,
        marital: memberForm.marital,
        relation: memberForm.relation,
        religion: memberForm.religion || family?.religion || '',
        education: memberForm.education,
        occupation: memberForm.occupation.trim(),
        authId: memberForm.authId.trim()
      }
      await addFamilyMember(id, member)
      setFamily(prev => {
        const stats = { ...(prev.stats || {}), members: (prev.stats?.members || 0) + 1 }
        const newKey = genderStatKey(member.gender)
        if (newKey) stats[newKey] = (stats[newKey] || 0) + 1
        return { ...prev, familyMembers: [...(prev.familyMembers || []), member], stats }
      })
      resetMemberForm()
    } catch (e) {
      alert('Failed to add member: ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  if (!family) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center text-gray-400 text-sm">
        {loading ? 'Loading...' : 'Family not found'}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-green-50">
      <Head>
        <title>{family.headName} — San Satsole</title>
      </Head>

      <div className="bg-emerald-800 text-white border-b border-emerald-700/60 px-4 py-3 shadow-sm sticky top-0 z-30">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={
                router.query.from === 'members'
                  ? '/admin/members'
                  : router.query.from === 'families' || router.query.add === '1'
                    ? '/admin/families'
                    : `/families${viaAdmin ? '?admin=1' : ''}`
              }
              className="text-emerald-100 hover:text-white shrink-0"
            >
              <span className="material-icons-outlined text-2xl">arrow_back</span>
            </Link>
            <h1 className="text-lg font-bold text-white truncate">{family.headName}</h1>
          </div>
          {viaAdmin && (!editingFamily ? (
            <button
              type="button"
              onClick={startEditFamily}
              className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-emerald-800 text-xs font-bold hover:bg-emerald-50 transition-colors shadow-sm"
            >
              <span className="material-icons-outlined text-sm">edit</span>
              {t('Edit', 'ସମ୍ପାଦନା')}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleUpdateFamily}
              disabled={!isOnline || saving}
              className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-emerald-800 text-xs font-bold hover:bg-emerald-50 transition-colors shadow-sm disabled:opacity-50"
            >
              <span className="material-icons-outlined text-sm">save</span>
              {saving ? t('Saving...', 'ସେଭ୍ ହେଉଛି...') : t('Update', 'ଅପଡେଟ୍')}
            </button>
          ))}
        </div>
      </div>

      <main className="max-w-md mx-auto px-4 pt-3 space-y-3 pb-10">
        {viaAdmin && <OfflineWriteNotice t={t} />}
        <div className="bg-emerald-800 rounded-2xl shadow-sm p-3">
          <div className="flex items-center justify-between gap-2.5 mb-1.5">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-11 h-11 bg-white/20 rounded-full flex items-center justify-center text-white text-base font-bold shadow-sm ring-2 ring-white/40 ring-offset-0 shrink-0">
                {family.headName.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </div>
              <div className="min-w-0">
                <p className="text-base font-bold text-white truncate leading-tight">{family.headName}</p>
                {family.mobile && (
                  <p className="text-[11px] text-emerald-200 font-mono flex items-center gap-1 mt-0.5 leading-tight">
                    <span className="material-icons-outlined text-[12px] text-emerald-300">phone</span>
                    <span>{family.mobile}</span>
                  </p>
                )}
                {family.religion && (
                  <p className="text-[11px] font-medium text-emerald-100 mt-0.5 leading-tight">
                    {RELIGION_OPTIONS.find(o => o.value === family.religion) ? t(RELIGION_OPTIONS.find(o => o.value === family.religion).en, RELIGION_OPTIONS.find(o => o.value === family.religion).od) : family.religion}
                  </p>
                )}
              </div>
            </div>
            <div className="shrink-0 flex flex-col gap-1">
              <div className="text-center bg-white/10 border border-white/20 rounded-lg px-2.5 py-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-200 leading-none">{t('House No.', 'ଘର ନଂ')}</p>
                <p className="text-base sm:text-lg font-extrabold text-white font-mono leading-none mt-1">{family.houseNo || '—'}</p>
              </div>
              <div className="text-center bg-white/10 border border-white/20 rounded-lg px-2.5 py-1">
                <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-200 leading-none">{t('Booth Serial No.', 'ବୁଥ୍ କ୍ରମିକ ନଂ')}</p>
                <p className="text-sm sm:text-base font-extrabold text-white font-mono leading-none mt-1">{family.serialNo || '—'}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center text-center gap-1.5 text-emerald-100 pt-1 border-t border-white/10">
            <span className="material-icons-outlined text-sm text-emerald-300 shrink-0">location_on</span>
            <span className="text-[11px] truncate">{family.address}</span>
          </div>
        </div>

        {!(viaAdmin && editingFamily) ? (
          <>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-2.5">
              <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">{t('Statistics', 'ପରିସଂଖ୍ୟାନ')}</h3>
              <div className="flex justify-between text-center">
                <div className="flex-1 border-r border-gray-100">
                  <p className="text-base font-bold text-gray-800">{family.stats?.members ?? 0}</p>
                  <span className="text-[9px] text-gray-400">{t('Members', 'ସଦସ୍ୟ')}</span>
                </div>
                <div className="flex-1 border-r border-gray-100">
                  <p className="text-base font-bold text-gray-800">{family.stats?.male ?? 0}</p>
                  <span className="text-[9px] text-gray-400">{t('Male', 'ପୁରୁଷ')}</span>
                </div>
                <div className="flex-1">
                  <p className="text-base font-bold text-gray-800">{family.stats?.female ?? 0}</p>
                  <span className="text-[9px] text-gray-400">{t('Female', 'ମହିଳା')}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold text-gray-800 px-1">{t('Family Members', 'ପରିବାର ସଦସ୍ୟ')}</h3>
              {family.familyMembers.map((member, i) => {
                const theme = getMemberCardTheme()
                const minor = isMinorMember(member)
                const memberMobile = member.mobile || (member.role === 'Head' ? family.mobile : '')
                const memberSerial = minor ? t('Minor', 'ନାବାଳକ') : member.serialNo
                const memberEpic = minor ? t('Minor', 'ନାବାଳକ') : member.epicNo
                const memberParams = new URLSearchParams()
                if (router.query.from) memberParams.set('from', String(router.query.from))
                if (router.query.admin === '1' && viaAdmin) memberParams.set('admin', '1')
                const memberQs = memberParams.toString()
                const memberHref = `/family/${id}/member/${i}${memberQs ? `?${memberQs}` : ''}`
                return (
                <Link key={i} href={memberHref} className={`block ${theme.card} rounded-2xl border shadow-sm p-3 cursor-pointer transition-all`}>
                  <div className="flex items-center gap-3">
                    <MemberAvatar
                      photoUrl={member.photoUrl}
                      name={member.name}
                      initials={member.initials}
                      gradientClass={theme.avatar}
                      ringClass={theme.ring}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-800">{member.name}{member.age > 0 ? <span className="ml-1.5 inline-block bg-emerald-50 text-emerald-600 font-medium px-1.5 py-0.5 rounded-lg text-[10px]">{member.age}{t('years', 'ବୟସ')}</span> : null}{member.role === 'Head' ? <span className="ml-1.5 inline-block bg-emerald-100 text-emerald-700 font-medium px-1.5 py-0.5 rounded-lg text-[10px]">{t('Head', 'ମୁଖିଆ')}</span> : null}</p>
                      <div className="text-xs text-gray-600 flex items-center gap-2 flex-wrap">
                        <p>{t(member.gender, member.gender === 'Male' ? 'ପୁରୁଷ' : member.gender === 'Female' ? 'ମହିଳା' : '')} <span className="text-gray-300 mx-1">.</span> {t(member.marital, member.marital === 'Married' ? 'ବିବାହିତ' : member.marital === 'Unmarried' ? 'ଅବିବାହିତ' : 'ବିଧବା/ବିଧୁର')}</p>
                        {(member.religion || family.religion) && <><span className="text-gray-300">·</span><span>{member.religion || family.religion}</span></>}
                        {member.education && member.education !== 'None' || member.occupation && member.occupation !== 'None' ? <span className="w-1.5 h-1.5 rounded-full bg-gray-300 inline-block shrink-0"></span> : null}
                        {member.education && member.education !== 'None' ? <span>{t(member.education, member.education === 'Graduate' ? 'ସ୍ନାତକ' : member.education)}</span> : null}
                        {member.education && member.education !== 'None' && member.occupation && member.occupation !== 'None' ? <span className="text-gray-300 mx-1">.</span> : null}
                        {member.occupation && member.occupation !== 'None' ? <span>{t(member.occupation, member.occupation === 'Farmer' ? 'ଚାଷୀ' : member.occupation)}</span> : null}
                      </div>
                      {(memberMobile || member.aadhaar || memberEpic || memberSerial) && (
                        <p className="text-[10px] font-mono text-gray-700 mt-0.5 truncate">
                          {memberMobile ? `${t('Mobile', 'ମୋବାଇଲ')}: ${memberMobile}` : ''}
                          {memberMobile && (memberSerial || member.aadhaar || memberEpic) ? ' · ' : ''}
                          {memberSerial ? `${t('Booth Sl', 'ବୁଥ୍ କ୍ର.')}: ${memberSerial}` : ''}
                          {memberSerial && (member.aadhaar || memberEpic) ? ' · ' : ''}
                          {member.aadhaar ? `${t('Aadhaar', 'ଆଧାର')}: ${formatAadhaar(member.aadhaar)}` : ''}
                          {member.aadhaar && memberEpic ? ' · ' : ''}
                          {memberEpic ? `${t('EPIC', 'EPIC')}: ${memberEpic}` : ''}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 inline-flex items-center px-2.5 py-1 rounded-lg border border-emerald-200/80 bg-white/85 text-emerald-800 text-[11px] font-bold shadow-sm">
                      {t('View', 'ଦେଖନ୍ତୁ')}
                    </span>
                  </div>
                </Link>
                )
              })}
            </div>

            {viaAdmin && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteFamily(true)}
                  disabled={!isOnline || saving}
                  className="w-full py-2.5 border border-red-200 bg-white text-red-600 font-semibold text-sm rounded-xl hover:bg-red-50 transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <span className="material-icons-outlined text-base">delete</span>
                  {t('Delete Family', 'ପରିବାର ହଟାନ୍ତୁ')}
                </button>
              </div>
            )}
          </>
        ) : (
          <form onSubmit={handleUpdateFamily} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3.5">
            <h2 className="text-sm font-bold text-gray-800">{t('Edit Family Details', 'ପରିବାର ବିବରଣୀ ସମ୍ପାଦନା')}</h2>

            {familyFormError && (
              <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {familyFormError}
              </p>
            )}

            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Authorization ID', 'ଅଥରାଇଜେସନ୍ ID')}</label>
              <input type="password" inputMode="numeric" value={familyForm.authId} onChange={e => setFamilyForm(p => ({ ...p, authId: e.target.value }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('Enter authorization ID', 'ଅଥରାଇଜେସନ୍ ID ଦିଅନ୍ତୁ')} />
              {familyForm.authId && !isAdminPassword(familyForm.authId) && <p className="text-[10px] text-red-500 mt-1">{t('Invalid authorization ID', 'ଅବୈଧ ଅଥରାଇଜେସନ୍ ID')}</p>}
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Head of Family - Full Name', 'ପରିବାର ମୁଖ୍ୟ - ପୂରା ନାମ')}</label>
              <input value={familyForm.headName} onChange={e => setFamilyForm(p => ({ ...p, headName: e.target.value }))} required className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('Enter full name', 'ପୂରା ନାମ ଦିଅନ୍ତୁ')} />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Mobile Number', 'ମୋବାଇଲ ନମ୍ବର')}</label>
              <input type="tel" inputMode="numeric" maxLength={10} value={familyForm.mobile} onChange={e => setFamilyForm(p => ({ ...p, mobile: normalizeMobile(e.target.value) }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm tracking-wider focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder="9876543210" />
              {!isValidMobileInput(familyForm.mobile) && <p className="text-[10px] text-red-500 mt-1">{t('Mobile number must be 10 digits', 'ମୋବାଇଲ ନମ୍ବର ୧୦ ଅଙ୍କର ହେବା ଆବଶ୍ୟକ')}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('House No.', 'ଘର ନଂ')}</label>
                <input value={familyForm.houseNo} onChange={e => setFamilyForm(p => ({ ...p, houseNo: e.target.value }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('e.g. H-12 (optional)', 'ଯଥା H-12 (ଇଚ୍ଛାଧୀନ)')} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Booth Serial No.', 'ବୁଥ୍ କ୍ରମିକ ନଂ')}</label>
                <input value={familyForm.serialNo} onChange={e => setFamilyForm(p => ({ ...p, serialNo: e.target.value }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('Booth list serial number (optional)', 'ବୁଥ୍ ତାଲିକା କ୍ରମିକ ନମ୍ବର (ଇଚ୍ଛାଧୀନ)')} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Category', 'ବର୍ଗ')}</label>
                <select value={familyForm.category} onChange={e => setFamilyForm(p => ({ ...p, category: e.target.value }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent">
                  {FAMILY_CATEGORY_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Religion', 'ଧର୍ମ')}</label>
                <select value={familyForm.religion} onChange={e => setFamilyForm(p => ({ ...p, religion: e.target.value }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent">
                  <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
                  {RELIGION_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Address', 'ଠିକଣା')}</label>
              <textarea value={familyForm.address} onChange={e => setFamilyForm(p => ({ ...p, address: e.target.value }))} rows={2} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none" />
            </div>

            <div className="pt-2 flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteFamily(true)}
                disabled={!isOnline || saving}
                className="flex-1 py-2.5 border border-red-200 text-red-600 font-semibold text-sm rounded-xl hover:bg-red-50 transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
              >
                <span className="material-icons-outlined text-base">delete</span>
                {t('Delete', 'ହଟାନ୍ତୁ')}
              </button>
              <button
                type="button"
                onClick={() => setEditingFamily(false)}
                className="flex-1 py-2.5 border border-gray-200 text-gray-600 font-semibold text-sm rounded-xl hover:bg-gray-50 transition-colors"
              >
                {t('Cancel', 'ବାତିଲ')}
              </button>
              <button
                type="submit"
                disabled={!isOnline || saving || !familyForm.headName.trim() || !isAdminPassword(familyForm.authId) || !isValidMobileInput(familyForm.mobile)}
                className="flex-1 py-2.5 bg-emerald-700 text-white font-semibold text-sm rounded-xl hover:bg-emerald-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
              >
                <span className="material-icons-outlined text-base">save</span>
                {saving ? t('Saving...', 'ସେଭ୍ ହେଉଛି...') : t('Update', 'ଅପଡେଟ୍')}
              </button>
            </div>
          </form>
        )}
      </main>

      {viaAdmin && showForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end">
          <div className="w-full max-w-md mx-auto bg-white rounded-t-3xl p-6 shadow-xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-gray-800">{t('Add Member', 'ସଦସ୍ୟ ଯୋଡନ୍ତୁ')}</h2>
              <button onClick={resetMemberForm} className="text-gray-400 hover:text-gray-600">
                <span className="material-icons-outlined text-2xl">close</span>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Authorization ID', 'ଅଥରାଇଜେସନ୍ ID')}</label>
                <input type="password" inputMode="numeric" value={memberForm.authId} onChange={e => setMemberForm(p => ({ ...p, authId: e.target.value }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('Enter authorization ID', 'ଅଥରାଇଜେସନ୍ ID ଦିଅନ୍ତୁ')} />
                {memberForm.authId && !isAdminPassword(memberForm.authId) && <p className="text-[10px] text-red-500 mt-1">{t('Invalid authorization ID', 'ଅବୈଧ ଅଥରାଇଜେସନ୍ ID')}</p>}
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Full Name', 'ପୂରା ନାମ')}</label>
                <input value={memberForm.name} onChange={e => setMemberForm(p => ({ ...p, name: e.target.value }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('Enter full name', 'ପୂରା ନାମ ଦିଅନ୍ତୁ')} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Odia Name (Optional)', 'ଓଡ଼ିଆ ନାମ (ଇଚ୍ଛାଧୀନ)')}</label>
                <input value={memberForm.nameOd} onChange={e => setMemberForm(p => ({ ...p, nameOd: e.target.value }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('Auto-translated if left blank', 'ଖାଲି ରହିଲେ ସ୍ୱୟଂଚାଳିତ ଓଡ଼ିଆ ହେବ')} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Mobile Number', 'ମୋବାଇଲ ନମ୍ବର')}</label>
                <input type="tel" inputMode="numeric" maxLength={10} value={memberForm.mobile} onChange={e => setMemberForm(p => ({ ...p, mobile: normalizeMobile(e.target.value) }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm tracking-wider focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('10-digit mobile number (optional)', '୧୦-ଅଙ୍କ ବିଶିଷ୍ଟ ମୋବାଇଲ ନମ୍ବର')} />
                {!isValidMobileInput(memberForm.mobile) && <p className="text-[10px] text-red-500 mt-1">{t('Mobile number must be 10 digits', 'ମୋବାଇଲ ନମ୍ବର ୧୦ ଅଙ୍କର ହେବା ଆବଶ୍ୟକ')}</p>}
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Photo', 'ଫଟୋ')}</label>
                <div className="mt-1">
                  <PhotoField value={memberForm.photoUrl} onChange={v => setMemberForm(p => ({ ...p, photoUrl: v }))} t={t} />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Aadhaar Number', 'ଆଧାର ନମ୍ବର')}</label>
                <input type="text" inputMode="numeric" maxLength={12} value={memberForm.aadhaar} onChange={e => setMemberForm(p => ({ ...p, aadhaar: normalizeAadhaar(e.target.value) }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm tracking-wider focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('12-digit Aadhaar number (optional)', '୧୨-ଅଙ୍କ ବିଶିଷ୍ଟ ଆଧାର ନମ୍ବର')} />
                {!isValidAadhaarInput(memberForm.aadhaar) && <p className="text-[10px] text-red-500 mt-1">{t('Aadhaar number must be 12 digits', 'ଆଧାର ନମ୍ବର ୧୨ ଅଙ୍କର ହେବା ଆବଶ୍ୟକ')}</p>}
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Voter EPIC Number', 'ଭୋଟର EPIC ନମ୍ବର')}</label>
                <input type="text" maxLength={16} value={memberForm.epicNo} onChange={e => setMemberForm(p => ({ ...p, epicNo: normalizeEpicNo(e.target.value) }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('e.g. ABC1234567 (optional)', 'ଯଥା ABC1234567')} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Booth Serial No.', 'ବୁଥ୍ କ୍ରମିକ ନଂ')}</label>
                <input type="text" value={memberForm.serialNo} onChange={e => setMemberForm(p => ({ ...p, serialNo: e.target.value }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('Booth list serial number (optional)', 'ବୁଥ୍ ତାଲିକା କ୍ରମିକ ନମ୍ବର (ଇଚ୍ଛାଧୀନ)')} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Date of Birth', 'ଜନ୍ମ ତାରିଖ')}</label>
                <input type="date" value={memberForm.dob} onChange={e => setMemberForm(p => ({ ...p, dob: e.target.value }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Gender', 'ଲିଙ୍ଗ')}</label>
                <select value={memberForm.gender} onChange={e => setMemberForm(p => ({ ...p, gender: e.target.value }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent">
                  <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
                  <option value="Male">{t('Male', 'ପୁରୁଷ')}</option>
                  <option value="Female">{t('Female', 'ମହିଳା')}</option>
                  <option value="Third Gender">{t('Third Gender', 'ତୃତୀୟ ଲିଙ୍ଗ')}</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Marital Status', 'ବିବାହ ସ୍ଥିତି')}</label>
                <select value={memberForm.marital} onChange={e => setMemberForm(p => ({ ...p, marital: e.target.value }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent">
                  <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
                  <option value="Married">{t('Married', 'ବିବାହିତ')}</option>
                  <option value="Unmarried">{t('Unmarried', 'ଅବିବାହିତ')}</option>
                  <option value="Widowed">{t('Widowed', 'ବିଧବା/ବିଧୁର')}</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Relation with Head', 'ମୁଖିଆଙ୍କ ସହ ସମ୍ପର୍କ')}</label>
                <select value={memberForm.relation} onChange={e => setMemberForm(p => ({ ...p, relation: e.target.value }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent">
                  <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
                  {RELATION_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Religion', 'ଧର୍ମ')}</label>
                <select value={memberForm.religion} onChange={e => setMemberForm(p => ({ ...p, religion: e.target.value }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent">
                  <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
                  {RELIGION_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Education', 'ଶିକ୍ଷା')}</label>
                <select value={memberForm.education} onChange={e => setMemberForm(p => ({ ...p, education: e.target.value }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent">
                  <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
                  <option value="None">{t('None', 'ନାହିଁ')}</option>
                  <option value="5th">5th</option>
                  <option value="7th">7th</option>
                  <option value="8th">8th</option>
                  <option value="9th">9th</option>
                  <option value="10th">10th</option>
                  <option value="11th">11th</option>
                  <option value="12th">12th</option>
                  <option value="Graduate">{t('Graduate', 'ସ୍ନାତକ')}</option>
                  <option value="Post Graduate">{t('Post Graduate', 'ସ୍ନାତକୋତ୍ତର')}</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Occupation', 'ବୃତ୍ତି')}</label>
                <input value={memberForm.occupation} onChange={e => setMemberForm(p => ({ ...p, occupation: e.target.value }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('Enter occupation', 'ବୃତ୍ତି ଦିଅନ୍ତୁ')} />
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button onClick={resetMemberForm} className="flex-1 py-3 border border-gray-200 text-gray-600 font-semibold text-sm rounded-xl hover:bg-gray-50 transition-colors">
                {t('Cancel', 'ବାତିଲ')}
              </button>
              <button onClick={handleAddMember} disabled={!isOnline || saving || !memberForm.name.trim() || !isAdminPassword(memberForm.authId) || !isValidAadhaarInput(memberForm.aadhaar) || !isValidMobileInput(memberForm.mobile)} className="flex-1 py-3 bg-emerald-700 text-white font-semibold text-sm rounded-xl hover:bg-emerald-800 transition-colors disabled:opacity-50">
                {saving ? t('Saving...', 'ସେଭ୍ ହେଉଛି...') : t('Add Member', 'ସଦସ୍ୟ ଯୋଡନ୍ତୁ')}
              </button>
            </div>
          </div>
        </div>
      )}

      <PinConfirmModal
        open={confirmDeleteFamily}
        title={t('Delete Family', 'ପରିବାର ହଟାନ୍ତୁ')}
        message={t(
          `Delete "${family.headName}" and all its members permanently? Enter Admin PIN to confirm.`,
          `"${family.headName}" ପରିବାର ଓ ସମସ୍ତ ସଦସ୍ୟଙ୍କୁ ସ୍ଥାୟୀ ଭାବରେ ହଟାଇବେ କି? ନିଶ୍ଚିତ କରିବାକୁ ଆଡମିନ୍ PIN ଦିଅନ୍ତୁ।`
        )}
        confirmLabel={t('Delete Family', 'ହଟାନ୍ତୁ')}
        loading={saving}
        t={t}
        onCancel={() => setConfirmDeleteFamily(false)}
        onConfirm={handleDeleteFamily}
      />
    </div>
  )
}
