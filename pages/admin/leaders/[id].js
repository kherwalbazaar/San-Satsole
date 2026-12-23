import Link from 'next/link'
import { useRouter } from 'next/router'
import { useState, useEffect } from 'react'
import AdminGate from '../../../components/AdminGate'
import BottomNav from '../../../components/BottomNav'
import Head from 'next/head'
import { fetchLeader, updateLeader, deleteLeader } from '../../../lib/leaders'
import { useOnlineStatus } from '../../../lib/localCache'
import { LEADER_COLOR_THEMES, getFamilyCardTheme } from '../../../components/cardStyles'
import { adminInputCls, adminLabelCls, getInitials } from '../../../lib/adminCatalog'
import OfflineWriteNotice from '../../../components/OfflineWriteNotice'

function LeaderDetailInner({ t }) {
  const router = useRouter()
  const isOnline = useOnlineStatus()
  const { id } = router.query
  const [leader, setLeader] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ name: '', role: '', phone: '', colorKey: 'emerald' })

  useEffect(() => {
    if (!id) return
    let active = true
    fetchLeader(id)
      .then(data => { if (active) setLeader(data) })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [id])

  const startEdit = () => {
    if (!leader) return
    setForm({
      name: leader.name || '',
      role: leader.role || '',
      phone: leader.phone || '',
      colorKey: leader.colorKey || 'emerald',
    })
    setEditing(true)
  }

  const handleUpdate = async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    if (!form.name.trim() || !form.role.trim()) return
    setSaving(true)
    try {
      await updateLeader(id, form)
      setLeader(prev => ({
        ...prev,
        name: form.name.trim(),
        initials: getInitials(form.name),
        role: form.role.trim(),
        phone: form.phone.trim(),
        colorKey: form.colorKey,
      }))
      setEditing(false)
    } catch (err) {
      alert('Failed to update leader: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm(t('Delete this village leader?', 'ଏହି ଗାଁ ନେତାଙ୍କୁ ହଟାଇବେ?'))) return
    setSaving(true)
    try {
      await deleteLeader(id)
      router.push('/admin/leaders')
    } catch (err) {
      alert('Failed to delete leader: ' + err.message)
      setSaving(false)
    }
  }

  const cardTheme = getFamilyCardTheme()

  return (
    <>
      <div className="bg-emerald-800 text-white border-b border-emerald-700/60 px-4 py-3 shadow-sm sticky top-0 z-30">
        <div className="max-w-md mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/admin/leaders" className="text-emerald-100 hover:text-white shrink-0" aria-label={t('Back', 'ଫେରନ୍ତୁ')}>
              <span className="material-icons-outlined text-2xl">arrow_back</span>
            </Link>
            <h1 className="text-lg font-bold text-white truncate">{t('Leader Details', 'ନେତା ବିବରଣୀ')}</h1>
          </div>
          {leader && (!editing ? (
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
              disabled={!isOnline || saving || !form.name.trim() || !form.role.trim()}
              className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-emerald-800 text-xs font-bold hover:bg-emerald-50 transition-colors shadow-sm disabled:opacity-50"
            >
              <span className="material-icons-outlined text-sm">save</span>
              {saving ? t('Saving...', 'ସେଭ୍ ହେଉଛି...') : t('Update', 'ଅପଡେଟ୍')}
            </button>
          ))}
        </div>
      </div>

      <main className="max-w-md mx-auto px-4 pt-4 pb-28 space-y-4">
        <OfflineWriteNotice t={t} />
        {!leader ? (
          <p className="text-center text-xs text-gray-400 py-10">
            {loading ? t('Loading...', 'ଲୋଡ୍ ହେଉଛି...') : t('Leader not found', 'ନେତା ମିଳିଲେ ନାହିଁ')}
          </p>
        ) : (
          <>
            <section className={`${cardTheme.card} rounded-2xl border shadow-sm p-4 flex items-center gap-3.5`}>
              <div className={`w-16 h-16 rounded-full bg-gradient-to-r ${cardTheme.avatar} flex items-center justify-center text-white text-lg font-bold shadow-sm ring-2 ${cardTheme.ring} shrink-0`}>
                {leader.initials || getInitials(leader.name)}
              </div>
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-gray-900 truncate">{leader.name}</h2>
                <span className={`inline-block text-xs font-semibold ${cardTheme.badge} rounded-full px-3 py-0.5 mt-1`}>
                  {leader.role}
                </span>
              </div>
            </section>

            {!editing ? (
              <section className="bg-white rounded-2xl border border-gray-100 shadow-sm divide-y divide-gray-100">
                <div className="px-4 py-3 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{t('Name', 'ନାମ')}</span>
                  <span className="text-sm font-bold text-gray-800">{leader.name}</span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{t('Role', 'ପଦବୀ')}</span>
                  <span className="text-sm font-bold text-gray-800">{leader.role}</span>
                </div>
                {leader.phone && (
                  <div className="px-4 py-3 flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{t('Mobile', 'ମୋବାଇଲ')}</span>
                    <span className="text-sm font-bold text-gray-800 font-mono">{leader.phone}</span>
                  </div>
                )}
              </section>
            ) : (
              <form id="edit-leader-form" onSubmit={handleUpdate} className="bg-white rounded-2xl border border-emerald-100 shadow-sm p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-gray-800">{t('Edit Leader', 'ନେତା ସମ୍ପାଦନା')}</h3>
                  <button type="button" onClick={() => setEditing(false)} className="text-gray-400 hover:text-gray-600">
                    <span className="material-icons-outlined text-xl">close</span>
                  </button>
                </div>

                <div>
                  <label className={adminLabelCls}>{t('Full Name', 'ପୂରା ନାମ')}</label>
                  <input
                    value={form.name}
                    onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                    required
                    className={adminInputCls}
                  />
                </div>

                <div>
                  <label className={adminLabelCls}>{t('Role / Designation', 'ପଦବୀ')}</label>
                  <input
                    value={form.role}
                    onChange={e => setForm(p => ({ ...p, role: e.target.value }))}
                    required
                    className={adminInputCls}
                  />
                </div>

                <div>
                  <label className={adminLabelCls}>{t('Mobile (Optional)', 'ମୋବାଇଲ (ଇଚ୍ଛାଧୀନ)')}</label>
                  <input
                    value={form.phone}
                    onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                    className={adminInputCls}
                    placeholder="9876543210"
                  />
                </div>

                <div>
                  <label className={adminLabelCls}>{t('Badge Color', 'ରଙ୍ଗ')}</label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {Object.entries(LEADER_COLOR_THEMES).map(([key, theme]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setForm(p => ({ ...p, colorKey: key }))}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                          form.colorKey === key ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-200' : 'border-gray-200 bg-white text-gray-600'
                        }`}
                      >
                        <span className={`w-3.5 h-3.5 rounded-full bg-gradient-to-r ${theme.avatar}`} />
                        {theme.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 flex gap-2.5">
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={!isOnline || saving}
                    className="flex-1 py-2.5 border border-red-200 text-red-600 font-semibold text-sm rounded-xl hover:bg-red-50 transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
                  >
                    <span className="material-icons-outlined text-base">delete</span>
                    {t('Delete', 'ହଟାନ୍ତୁ')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="flex-1 py-2.5 border border-gray-200 text-gray-600 font-semibold text-sm rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    {t('Cancel', 'ବାତିଲ')}
                  </button>
                  <button
                    type="submit"
                    disabled={!isOnline || saving || !form.name.trim() || !form.role.trim()}
                    className="flex-1 py-2.5 bg-emerald-700 text-white font-semibold text-sm rounded-xl hover:bg-emerald-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
                  >
                    <span className="material-icons-outlined text-base">save</span>
                    {saving ? t('Saving...', 'ସେଭ୍ ହେଉଛି...') : t('Update', 'ଅପଡେଟ୍')}
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </main>
    </>
  )
}

export default function AdminLeaderDetailPage() {
  const [lang, setLang] = useState('en')
  const t = (en, od) => (lang === 'en' ? en : od)

  useEffect(() => {
    const saved = sessionStorage.getItem('lang')
    if (saved) setLang(saved)
  }, [])

  return (
    <div className="min-h-screen bg-green-50">
      <Head>
        <title>{t('Leader Details', 'ନେତା ବିବରଣୀ')} — San Satsole</title>
      </Head>

      <AdminGate t={t}>
        {() => <LeaderDetailInner t={t} />}
      </AdminGate>

      <BottomNav lang={lang} t={t} />
    </div>
  )
}
