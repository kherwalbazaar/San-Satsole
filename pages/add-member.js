import Head from 'next/head'
import { useRouter } from 'next/router'
import { useState, useEffect } from 'react'
import { fetchAllFamilies, addFamilyMember } from '../lib/families'
import { ADMIN_PASSWORD, isAdminPassword, isAdminUnlocked } from '../lib/admin'
import { useOnlineStatus } from '../lib/localCache'
import PhotoField from '../components/PhotoField'
import OfflineWriteNotice from '../components/OfflineWriteNotice'
import {
  GENDER_OPTIONS,
  MARITAL_OPTIONS,
  EDUCATION_OPTIONS,
  RELATION_OPTIONS,
  RELIGION_OPTIONS,
  getFamilyCategory,
  translateCategory,
  buildNewMemberData,
  normalizeAadhaar,
  isValidAadhaarInput,
  normalizeEpicNo,
  normalizeMobile,
  isValidMobileInput,
} from '../lib/adminCatalog'

const fieldCls =
  'w-full mt-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent'
const labelCls = 'text-xs font-semibold text-gray-500 uppercase tracking-wide'

export default function AddMemberPage() {
  const router = useRouter()
  const isOnline = useOnlineStatus()
  const [lang, setLang] = useState('en')
  const [families, setFamilies] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    authId: '',
    familyId: '',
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
  })

  const t = (en, od) => (lang === 'en' ? en : od)

  useEffect(() => {
    const saved = sessionStorage.getItem('lang')
    if (saved) setLang(saved)
  }, [])

  useEffect(() => {
    if (router.query.admin === '1' || isAdminUnlocked()) {
      setForm(prev => ({ ...prev, authId: ADMIN_PASSWORD }))
    }
  }, [router.query.admin])

  useEffect(() => {
    let active = true
    fetchAllFamilies()
      .then(data => {
        if (!active) return
        setFamilies(data)
        setForm(prev => {
          if (prev.familyId) return prev
          const queryFam = typeof router.query.familyId === 'string' ? router.query.familyId : ''
          return { ...prev, familyId: queryFam || data[0]?.id || '' }
        })
      })
      .catch(() => {
        if (active) setFamilies([])
      })
    return () => { active = false }
  }, [router.query.familyId])

  const updateField = (field, value) => setForm(prev => ({ ...prev, [field]: value }))

  const goBack = () => {
    if (router.query.from === 'admin-members') router.push('/admin/members')
    else if (typeof router.query.familyId === 'string' && router.query.familyId) router.push(`/family/${router.query.familyId}`)
    else if (router.query.admin === '1') router.push('/admin')
    else router.back()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.familyId || !form.name.trim() || !isAdminPassword(form.authId) || !isValidAadhaarInput(form.aadhaar) || !isValidMobileInput(form.mobile)) return
    setSaving(true)
    try {
      const member = { ...buildNewMemberData(form), authId: form.authId.trim() }
      await addFamilyMember(form.familyId, member)
      if (router.query.from === 'admin-members') {
        router.push('/admin/members')
      } else {
        router.push(`/family/${form.familyId}`)
      }
    } catch (err) {
      alert('Failed to add member: ' + err.message)
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-green-50">
      <Head>
        <title>{t('Add Member', 'ସଦସ୍ୟ ଯୋଡନ୍ତୁ')} — San Satsole</title>
      </Head>

      <div className="bg-emerald-800 text-white border-b border-emerald-700/60 px-4 py-3 shadow-sm sticky top-0 z-30">
        <div className="max-w-md mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={goBack} className="text-emerald-100 hover:text-white shrink-0" aria-label={t('Back', 'ଫେରନ୍ତୁ')}>
              <span className="material-icons-outlined text-2xl">arrow_back</span>
            </button>
            <h1 className="text-lg font-bold text-white truncate">{t('Add Member', 'ସଦସ୍ୟ ଯୋଡନ୍ତୁ')}</h1>
          </div>
          <button
            type="submit"
            form="add-member-form"
            disabled={!isOnline || saving || !form.familyId || !form.name.trim() || !isAdminPassword(form.authId) || !isValidAadhaarInput(form.aadhaar) || !isValidMobileInput(form.mobile)}
            className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-emerald-800 text-xs font-bold hover:bg-emerald-50 transition-colors shadow-sm disabled:opacity-50"
          >
            <span className="material-icons-outlined text-sm">save</span>
            {saving ? t('Saving...', 'ସେଭ୍ ହେଉଛି...') : t('Save', 'ସେଭ୍')}
          </button>
        </div>
      </div>

      <form id="add-member-form" onSubmit={handleSubmit} className="max-w-md mx-auto px-4 pt-6 pb-24 space-y-4">
        <OfflineWriteNotice t={t} />
        <div>
          <label className={labelCls}>{t('Authorization ID', 'ଅଥରାଇଜେସନ୍ ID')}</label>
          <input
            type="password"
            inputMode="numeric"
            value={form.authId}
            onChange={e => updateField('authId', e.target.value)}
            className={fieldCls}
            placeholder={t('Enter authorization ID', 'ଅଥରାଇଜେସନ୍ ID ଦିଅନ୍ତୁ')}
          />
          {form.authId && !isAdminPassword(form.authId) && (
            <p className="text-[10px] text-red-500 mt-1">{t('Invalid authorization ID', 'ଅବୈଧ ଅଥରାଇଜେସନ୍ ID')}</p>
          )}
        </div>

        <div>
          <label className={labelCls}>{t('Family', 'ପରିବାର')}</label>
          <select
            value={form.familyId}
            onChange={e => updateField('familyId', e.target.value)}
            required
            disabled={families === null}
            className={fieldCls}
          >
            <option value="">{families === null ? t('Loading families...', 'ପରିବାର ଲୋଡ୍ ହେଉଛି...') : t('Select family', 'ପରିବାର ବାଛନ୍ତୁ')}</option>
            {(families || []).map(f => (
              <option key={f.id} value={f.id}>
                {f.headName} ({f.familyId}) — {translateCategory(getFamilyCategory(f), t)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelCls}>{t('Full Name', 'ପୂରା ନାମ')}</label>
          <input
            value={form.name}
            onChange={e => updateField('name', e.target.value)}
            required
            className={fieldCls}
            placeholder={t('Enter full name', 'ପୂରା ନାମ ଦିଅନ୍ତୁ')}
          />
        </div>

        <div>
          <label className={labelCls}>{t('Odia Name (Optional)', 'ଓଡ଼ିଆ ନାମ (ଇଚ୍ଛାଧୀନ)')}</label>
          <input
            value={form.nameOd}
            onChange={e => updateField('nameOd', e.target.value)}
            className={fieldCls}
            placeholder={t('Auto-translated if left blank', 'ଖାଲି ରହିଲେ ସ୍ୱୟଂଚାଳିତ ଓଡ଼ିଆ ହେବ')}
          />
        </div>

        <div>
          <label className={labelCls}>{t('Mobile Number', 'ମୋବାଇଲ ନମ୍ବର')}</label>
          <input
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={form.mobile}
            onChange={e => updateField('mobile', normalizeMobile(e.target.value))}
            className={`${fieldCls} tracking-wider`}
            placeholder={t('10-digit mobile number (optional)', '୧୦-ଅଙ୍କ ବିଶିଷ୍ଟ ମୋବାଇଲ ନମ୍ବର')}
          />
          {!isValidMobileInput(form.mobile) && (
            <p className="text-[10px] text-red-500 mt-1">{t('Mobile number must be 10 digits', 'ମୋବାଇଲ ନମ୍ବର ୧୦ ଅଙ୍କର ହେବା ଆବଶ୍ୟକ')}</p>
          )}
        </div>

        <div>
          <label className={labelCls}>{t('Photo', 'ଫଟୋ')}</label>
          <div className="mt-1">
            <PhotoField value={form.photoUrl} onChange={v => updateField('photoUrl', v)} t={t} />
          </div>
        </div>

        <div>
          <label className={labelCls}>{t('Aadhaar Number', 'ଆଧାର ନମ୍ବର')}</label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={12}
            value={form.aadhaar}
            onChange={e => updateField('aadhaar', normalizeAadhaar(e.target.value))}
            className={`${fieldCls} tracking-wider`}
            placeholder={t('12-digit Aadhaar number (optional)', '୧୨-ଅଙ୍କ ବିଶିଷ୍ଟ ଆଧାର ନମ୍ବର')}
          />
          {!isValidAadhaarInput(form.aadhaar) && (
            <p className="text-[10px] text-red-500 mt-1">{t('Aadhaar number must be 12 digits', 'ଆଧାର ନମ୍ବର ୧୨ ଅଙ୍କର ହେବା ଆବଶ୍ୟକ')}</p>
          )}
        </div>

        <div>
          <label className={labelCls}>{t('Voter EPIC Number', 'ଭୋଟର EPIC ନମ୍ବର')}</label>
          <input
            type="text"
            maxLength={16}
            value={form.epicNo}
            onChange={e => updateField('epicNo', normalizeEpicNo(e.target.value))}
            className={`${fieldCls} uppercase tracking-wider`}
            placeholder={t('e.g. ABC1234567 (optional)', 'ଯଥା ABC1234567')}
          />
        </div>

        <div>
          <label className={labelCls}>{t('Booth Serial No.', 'ବୁଥ୍ କ୍ରମିକ ନଂ')}</label>
          <input
            type="text"
            value={form.serialNo}
            onChange={e => updateField('serialNo', e.target.value)}
            className={fieldCls}
            placeholder={t('Booth list serial number (optional)', 'ବୁଥ୍ ତାଲିକା କ୍ରମିକ ନମ୍ବର (ଇଚ୍ଛାଧୀନ)')}
          />
        </div>

        <div>
          <label className={labelCls}>{t('Date of Birth', 'ଜନ୍ମ ତାରିଖ')}</label>
          <input
            type="date"
            value={form.dob}
            onChange={e => updateField('dob', e.target.value)}
            className={fieldCls}
          />
        </div>

        <div>
          <label className={labelCls}>{t('Gender', 'ଲିଙ୍ଗ')}</label>
          <select value={form.gender} onChange={e => updateField('gender', e.target.value)} className={fieldCls}>
            <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
            {GENDER_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelCls}>{t('Marital Status', 'ବିବାହ ସ୍ଥିତି')}</label>
          <select value={form.marital} onChange={e => updateField('marital', e.target.value)} className={fieldCls}>
            <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
            {MARITAL_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelCls}>{t('Relation with Head', 'ମୁଖିଆଙ୍କ ସହ ସମ୍ପର୍କ')}</label>
          <select value={form.relation} onChange={e => updateField('relation', e.target.value)} className={fieldCls}>
            <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
            {RELATION_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelCls}>{t('Religion', 'ଧର୍ମ')}</label>
          <select value={form.religion} onChange={e => updateField('religion', e.target.value)} className={fieldCls}>
            <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
            {RELIGION_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelCls}>{t('Education', 'ଶିକ୍ଷା')}</label>
          <select value={form.education} onChange={e => updateField('education', e.target.value)} className={fieldCls}>
            <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
            {EDUCATION_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelCls}>{t('Occupation', 'ବୃତ୍ତି')}</label>
          <input
            value={form.occupation}
            onChange={e => updateField('occupation', e.target.value)}
            className={fieldCls}
            placeholder={t('Farmer, Student...', 'ଚାଷୀ, ଛାତ୍ର...')}
          />
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={goBack}
            className="flex-1 py-3 border border-gray-200 text-gray-600 font-semibold text-sm rounded-xl hover:bg-gray-50 transition-colors"
          >
            {t('Cancel', 'ବାତିଲ')}
          </button>
          <button
            type="submit"
            disabled={!isOnline || saving || !form.familyId || !form.name.trim() || !isAdminPassword(form.authId) || !isValidAadhaarInput(form.aadhaar) || !isValidMobileInput(form.mobile)}
            className="flex-1 py-3 bg-emerald-700 text-white font-semibold text-sm rounded-xl hover:bg-emerald-800 transition-colors disabled:opacity-50"
          >
            {saving ? t('Saving...', 'ସେଭ୍ ହେଉଛି...') : t('Add Member', 'ସଦସ୍ୟ ଯୋଡନ୍ତୁ')}
          </button>
        </div>
      </form>
    </div>
  )
}
