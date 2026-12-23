import Head from 'next/head'
import { useRouter } from 'next/router'
import { useState, useEffect } from 'react'
import { addFamily } from '../lib/families'
import { ADMIN_PASSWORD, isAdminPassword, isAdminUnlocked } from '../lib/admin'
import { RELIGION_OPTIONS, normalizeAadhaar, isValidAadhaarInput, normalizeEpicNo, normalizeMobile, isValidMobileInput } from '../lib/adminCatalog'
import { useOnlineStatus } from '../lib/localCache'
import PhotoField from '../components/PhotoField'
import OfflineWriteNotice from '../components/OfflineWriteNotice'

export default function AddFamily() {
  const router = useRouter()
  const isOnline = useOnlineStatus()
  const [lang, setLang] = useState('en')
  const [form, setForm] = useState({ name: '', nameOd: '', mobile: '', houseNo: '', serialNo: '', religion: '', aadhaar: '', epicNo: '', photoUrl: '', gender: '', marriage: '', education: '', occupation: '', category: '', authId: '' })
  const [saving, setSaving] = useState(false)
  const t = (en, od) => lang === 'en' ? en : od

  useEffect(() => {
    const saved = sessionStorage.getItem('lang')
    if (saved) setLang(saved)
  }, [])

  // Opened from the unlocked Admin panel: pre-authorize the form.
  useEffect(() => {
    if (router.query.admin === '1' || isAdminUnlocked()) {
      setForm(prev => ({ ...prev, authId: ADMIN_PASSWORD }))
    }
  }, [router.query.admin])

  const updateField = (field, value) => setForm(prev => ({ ...prev, [field]: value }))
  const goBack = () => {
    if (router.query.from === 'admin-families') router.push('/admin/families')
    else if (router.query.admin === '1') router.push('/admin')
    else router.back()
  }

  const registerFamily = async () => {
    if (!form.name.trim()) return
    const mobile = normalizeMobile(form.mobile)
    setSaving(true)
    try {
      await addFamily({
        headName: form.name.trim(),
        mobile,
        houseNo: form.houseNo.trim(),
        serialNo: form.serialNo.trim(),
        religion: form.religion,
        head: form.name.trim(),
        authId: form.authId.trim(),
        tags: form.category && form.category !== 'General' ? [form.category] : [],
        address: 'San Satsole, Karakachia, Khunta, Mayurbhanj',
        familyId: '#SS-FAM-' + Math.floor(1000 + Math.random() * 9000),
        stats: { members: 1, male: form.gender === 'Male' ? 1 : 0, female: form.gender === 'Female' ? 1 : 0, third: form.gender === 'Third Gender' ? 1 : 0, avgAge: 0 },
        familyMembers: [{
          name: form.name.trim(),
          nameOd: form.nameOd.trim(),
          initials: form.name.trim().split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase(),
          role: 'Head',
          mobile,
          religion: form.religion,
          gender: form.gender,
          age: 0,
          marital: form.marriage || 'Unmarried',
          education: form.education,
          occupation: form.occupation.trim(),
          aadhaar: normalizeAadhaar(form.aadhaar),
          epicNo: normalizeEpicNo(form.epicNo),
          serialNo: form.serialNo.trim(),
          photoUrl: (form.photoUrl || '').trim(),
        }]
      })
      router.push(router.query.from === 'admin-families' ? '/admin/families' : '/families')
    } catch (e) {
      alert('Failed to save: ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-green-50">
      <Head>
        <title>{t('Register New Family', 'ନୂଆ ପରିବାର ପଞ୍ଜୀକରଣ')} — San Satsole</title>
      </Head>

      <div className="bg-emerald-800 text-white border-b border-emerald-700/60 px-4 py-3 shadow-sm sticky top-0 z-30">
        <div className="max-w-md mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={goBack} className="text-emerald-100 hover:text-white shrink-0">
              <span className="material-icons-outlined text-2xl">arrow_back</span>
            </button>
            <h1 className="text-lg font-bold text-white truncate">{t('Register New Family', 'ନୂଆ ପରିବାର ପଞ୍ଜୀକରଣ')}</h1>
          </div>
          <button
            type="button"
            onClick={registerFamily}
            disabled={!isOnline || saving || !form.name.trim() || !isAdminPassword(form.authId) || !isValidAadhaarInput(form.aadhaar) || !isValidMobileInput(form.mobile)}
            className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-emerald-800 text-xs font-bold hover:bg-emerald-50 transition-colors shadow-sm disabled:opacity-50"
          >
            <span className="material-icons-outlined text-sm">save</span>
            {saving ? t('Saving...', 'ସେଭ୍ ହେଉଛି...') : t('Save', 'ସେଭ୍')}
          </button>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 pt-6 pb-24 space-y-4">
        <OfflineWriteNotice t={t} />
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Authorization ID', 'ଅଥରାଇଜେସନ୍ ID')}</label>
          <input type="password" inputMode="numeric" value={form.authId} onChange={e => updateField('authId', e.target.value)} className="w-full mt-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('Enter authorization ID', 'ଅଥରାଇଜେସନ୍ ID ଦିଅନ୍ତୁ')} />
          {form.authId && !isAdminPassword(form.authId) && <p className="text-[10px] text-red-500 mt-1">{t('Invalid authorization ID', 'ଅବୈଧ ଅଥରାଇଜେସନ୍ ID')}</p>}
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Head of Family - Full Name', 'ପରିବାର ମୁଖ୍ୟ - ପୂରା ନାମ')}</label>
          <input value={form.name} onChange={e => updateField('name', e.target.value)} className="w-full mt-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('Enter full name', 'ପୂରା ନାମ ଦିଅନ୍ତୁ')} />
        </div>

        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Odia Name (Optional)', 'ଓଡ଼ିଆ ନାମ (ଇଚ୍ଛାଧୀନ)')}</label>
          <input value={form.nameOd} onChange={e => updateField('nameOd', e.target.value)} className="w-full mt-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('Auto-translated if left blank', 'ଖାଲି ରହିଲେ ସ୍ୱୟଂଚାଳିତ ଓଡ଼ିଆ ହେବ')} />
        </div>

        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Photo', 'ଫଟୋ')}</label>
          <div className="mt-1">
            <PhotoField value={form.photoUrl} onChange={v => updateField('photoUrl', v)} t={t} />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Gender', 'ଲିଙ୍ଗ')}</label>
          <select value={form.gender} onChange={e => updateField('gender', e.target.value)} className="w-full mt-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent">
            <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
            <option value="Male">{t('Male', 'ପୁରୁଷ')}</option>
            <option value="Female">{t('Female', 'ମହିଳା')}</option>
            <option value="Third Gender">{t('Third Gender', 'ତୃତୀୟ ଲିଙ୍ଗ')}</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Mobile Number', 'ମୋବାଇଲ ନମ୍ବର')}</label>
          <input type="tel" inputMode="numeric" maxLength={10} value={form.mobile} onChange={e => updateField('mobile', normalizeMobile(e.target.value))} className="w-full mt-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm tracking-wider focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder="9876543210" />
          {!isValidMobileInput(form.mobile) && (
            <p className="text-[10px] text-red-500 mt-1">{t('Mobile number must be 10 digits', 'ମୋବାଇଲ ନମ୍ବର ୧୦ ଅଙ୍କର ହେବା ଆବଶ୍ୟକ')}</p>
          )}
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('House No.', 'ଘର ନଂ')}</label>
          <input value={form.houseNo} onChange={e => updateField('houseNo', e.target.value)} className="w-full mt-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('e.g. H-12 (optional)', 'ଯଥା H-12 (ଇଚ୍ଛାଧୀନ)')} />
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Booth Serial No.', 'ବୁଥ୍ କ୍ରମିକ ନଂ')}</label>
          <input value={form.serialNo} onChange={e => updateField('serialNo', e.target.value)} className="w-full mt-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('Booth list serial number (optional)', 'ବୁଥ୍ ତାଲିକା କ୍ରମିକ ନମ୍ବର (ଇଚ୍ଛାଧୀନ)')} />
        </div>

        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Aadhaar Number', 'ଆଧାର ନମ୍ବର')}</label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={12}
            value={form.aadhaar}
            onChange={e => updateField('aadhaar', normalizeAadhaar(e.target.value))}
            className="w-full mt-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm tracking-wider focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            placeholder={t('12-digit Aadhaar number (optional)', '୧୨-ଅଙ୍କ ବିଶିଷ୍ଟ ଆଧାର ନମ୍ବର')}
          />
          {!isValidAadhaarInput(form.aadhaar) && (
            <p className="text-[10px] text-red-500 mt-1">{t('Aadhaar number must be 12 digits', 'ଆଧାର ନମ୍ବର ୧୨ ଅଙ୍କର ହେବା ଆବଶ୍ୟକ')}</p>
          )}
        </div>

        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Voter EPIC Number', 'ଭୋଟର EPIC ନମ୍ବର')}</label>
          <input
            type="text"
            maxLength={16}
            value={form.epicNo}
            onChange={e => updateField('epicNo', normalizeEpicNo(e.target.value))}
            className="w-full mt-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            placeholder={t('e.g. ABC1234567 (optional)', 'ଯଥା ABC1234567')}
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Marriage Status', 'ବିବାହ ସ୍ଥିତି')}</label>
          <select value={form.marriage} onChange={e => updateField('marriage', e.target.value)} className="w-full mt-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent">
            <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
            <option value="Married">{t('Married', 'ବିବାହିତ')}</option>
            <option value="Unmarried">{t('Unmarried', 'ଅବିବାହିତ')}</option>
            <option value="Widowed">{t('Widowed', 'ବିଧବା/ବିଧୁର')}</option>
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Education', 'ଶିକ୍ଷା')}</label>
          <select value={form.education} onChange={e => updateField('education', e.target.value)} className="w-full mt-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent">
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
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Category', 'ବର୍ଗ')}</label>
          <select value={form.category} onChange={e => updateField('category', e.target.value)} className="w-full mt-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent">
            <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
            <option value="BPL">BPL</option>
            <option value="APL">APL</option>
            <option value="Single Mother">{t('Single Mother', 'ଏକକ ମାତା')}</option>
            <option value="General">{t('General', 'ସାଧାରଣ')}</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Religion', 'ଧର୍ମ')}</label>
          <select value={form.religion} onChange={e => updateField('religion', e.target.value)} className="w-full mt-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent">
            <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
            {RELIGION_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Occupation', 'ବୃତ୍ତି')}</label>
          <input value={form.occupation} onChange={e => updateField('occupation', e.target.value)} className="w-full mt-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('Enter occupation', 'ବୃତ୍ତି ଦିଅନ୍ତୁ')} />
        </div>

        <div className="flex gap-3 pt-2">
          <button onClick={goBack} className="flex-1 py-3 border border-gray-200 text-gray-600 font-semibold text-sm rounded-xl hover:bg-gray-50 transition-colors">
            {t('Cancel', 'ବାତିଲ')}
          </button>
          <button onClick={registerFamily} disabled={!isOnline || saving || !form.name.trim() || !isAdminPassword(form.authId) || !isValidAadhaarInput(form.aadhaar) || !isValidMobileInput(form.mobile)} className="flex-1 py-3 bg-emerald-700 text-white font-semibold text-sm rounded-xl hover:bg-emerald-800 transition-colors disabled:opacity-50">
            {saving ? t('Saving...', 'ସେଭ୍ ହେଉଛି...') : t('Register Family', 'ପରିବାର ପଞ୍ଜୀକରଣ')}
          </button>
        </div>
      </div>
    </div>
  )
}