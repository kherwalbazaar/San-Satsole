import Head from 'next/head'
import { useRouter } from 'next/router'
import { useState, useEffect } from 'react'
import { addLeader } from '../lib/leaders'
import { ADMIN_PASSWORD, isAdminPassword, isAdminUnlocked } from '../lib/admin'
import { useOnlineStatus } from '../lib/localCache'
import { LEADER_COLOR_THEMES } from '../components/cardStyles'
import OfflineWriteNotice from '../components/OfflineWriteNotice'

const fieldCls =
  'w-full mt-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent'
const labelCls = 'text-xs font-semibold text-gray-500 uppercase tracking-wide'

const ROLE_PRESETS = ['Sarpanch', 'Naib Sarpanch', 'Ward Member', 'ASHA Worker', 'Headmaster', 'Anganwadi Worker']

export default function AddLeaderPage() {
  const router = useRouter()
  const isOnline = useOnlineStatus()
  const [lang, setLang] = useState('en')
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    authId: '',
    name: '',
    role: '',
    phone: '',
    colorKey: 'emerald',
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

  const goBack = () => {
    if (router.query.from === 'admin-leaders') router.push('/admin/leaders')
    else if (router.query.admin === '1') router.push('/admin')
    else router.back()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.role.trim() || !isAdminPassword(form.authId)) return
    setSaving(true)
    try {
      await addLeader(form)
      router.push('/admin/leaders')
    } catch (err) {
      alert('Failed to add leader: ' + err.message)
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-green-50">
      <Head>
        <title>{t('Add Village Leader', 'ନୂଆ ନେତା ଯୋଡନ୍ତୁ')} — San Satsole</title>
      </Head>

      <div className="bg-emerald-800 text-white border-b border-emerald-700/60 px-4 py-3 shadow-sm sticky top-0 z-30">
        <div className="max-w-md mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={goBack} className="text-emerald-100 hover:text-white shrink-0" aria-label={t('Back', 'ଫେରନ୍ତୁ')}>
              <span className="material-icons-outlined text-2xl">arrow_back</span>
            </button>
            <h1 className="text-lg font-bold text-white truncate">{t('Add Village Leader', 'ନୂଆ ନେତା ଯୋଡନ୍ତୁ')}</h1>
          </div>
          <button
            type="submit"
            form="add-leader-form"
            disabled={!isOnline || saving || !form.name.trim() || !form.role.trim() || !isAdminPassword(form.authId)}
            className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-emerald-800 text-xs font-bold hover:bg-emerald-50 transition-colors shadow-sm disabled:opacity-50"
          >
            <span className="material-icons-outlined text-sm">save</span>
            {saving ? t('Saving...', 'ସେଭ୍ ହେଉଛି...') : t('Save', 'ସେଭ୍')}
          </button>
        </div>
      </div>

      <form id="add-leader-form" onSubmit={handleSubmit} className="max-w-md mx-auto px-4 pt-6 pb-24 space-y-4">
        <OfflineWriteNotice t={t} />
        <div>
          <label className={labelCls}>{t('Authorization ID', 'ଅଥରାଇଜେସନ୍ ID')}</label>
          <input
            type="password"
            inputMode="numeric"
            value={form.authId}
            onChange={e => setForm(p => ({ ...p, authId: e.target.value }))}
            className={fieldCls}
            placeholder={t('Enter authorization ID', 'ଅଥରାଇଜେସନ୍ ID ଦିଅନ୍ତୁ')}
          />
          {form.authId && !isAdminPassword(form.authId) && (
            <p className="text-[10px] text-red-500 mt-1">{t('Invalid authorization ID', 'ଅବୈଧ ଅଥରାଇଜେସନ୍ ID')}</p>
          )}
        </div>

        <div>
          <label className={labelCls}>{t('Full Name', 'ପୂରା ନାମ')}</label>
          <input
            value={form.name}
            onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
            required
            className={fieldCls}
            placeholder={t('Enter leader name', 'ନେତାଙ୍କ ନାମ ଦିଅନ୍ତୁ')}
          />
        </div>

        <div>
          <label className={labelCls}>{t('Role / Designation', 'ପଦବୀ')}</label>
          <input
            value={form.role}
            onChange={e => setForm(p => ({ ...p, role: e.target.value }))}
            required
            className={fieldCls}
            placeholder={t('Sarpanch, Ward Member...', 'ସରପଞ୍ଚ, ୱାର୍ଡ ସଦସ୍ୟ...')}
          />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {ROLE_PRESETS.map(r => (
              <button
                key={r}
                type="button"
                onClick={() => setForm(p => ({ ...p, role: r }))}
                className={`text-[11px] px-2.5 py-1 rounded-full font-semibold transition-colors ${
                  form.role === r ? 'bg-emerald-700 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-emerald-50'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={labelCls}>{t('Mobile (Optional)', 'ମୋବାଇଲ (ଇଚ୍ଛାଧୀନ)')}</label>
          <input
            value={form.phone}
            onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
            className={fieldCls}
            placeholder="9876543210"
          />
        </div>

        <div>
          <label className={labelCls}>{t('Badge Color', 'ରଙ୍ଗ')}</label>
          <div className="flex flex-wrap gap-2 mt-2">
            {Object.entries(LEADER_COLOR_THEMES).map(([key, theme]) => (
              <button
                key={key}
                type="button"
                onClick={() => setForm(p => ({ ...p, colorKey: key }))}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                  form.colorKey === key ? 'border-emerald-600 bg-white shadow-sm ring-2 ring-emerald-200' : 'border-gray-200 bg-white/70 text-gray-600'
                }`}
              >
                <span className={`w-3.5 h-3.5 rounded-full bg-gradient-to-r ${theme.avatar}`} />
                {theme.label}
              </button>
            ))}
          </div>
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
            disabled={!isOnline || saving || !form.name.trim() || !form.role.trim() || !isAdminPassword(form.authId)}
            className="flex-1 py-3 bg-emerald-700 text-white font-semibold text-sm rounded-xl hover:bg-emerald-800 transition-colors disabled:opacity-50"
          >
            {saving ? t('Saving...', 'ସେଭ୍ ହେଉଛି...') : t('Add Leader', 'ନେତା ଯୋଡନ୍ତୁ')}
          </button>
        </div>
      </form>
    </div>
  )
}
