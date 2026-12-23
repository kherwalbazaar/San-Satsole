import Head from 'next/head'
import Link from 'next/link'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { fetchNotifications, getCachedNotificationsSync, addNotification } from '../lib/notifications'
import { ADMIN_PASSWORD, isAdminPassword, isAdminUnlocked, useAdminUnlocked } from '../lib/admin'
import { useOnlineStatus } from '../lib/localCache'
import BottomNav from '../components/BottomNav'
import OfflineWriteNotice from '../components/OfflineWriteNotice'

export default function Notifications() {
  const router = useRouter()
  const isOnline = useOnlineStatus()
  const adminUnlocked = useAdminUnlocked()
  const canAdd = adminUnlocked && router.query.admin === '1'
  const [lang, setLang] = useState('en')
  const [notifs, setNotifs] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', message: '', targetDate: '', authId: '' })
  const [saving, setSaving] = useState(false)
  const today = new Date().toISOString().split('T')[0]
  const t = (en, od) => lang === 'en' ? en : od

  useEffect(() => {
    const cached = getCachedNotificationsSync()
    if (Array.isArray(cached)) {
      setNotifs(cached)
      setLoading(false)
    }
    fetchNotifications().then(data => {
      setNotifs(data)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    const saved = sessionStorage.getItem('lang')
    if (saved) setLang(saved)
  }, [])

  // Opened from the unlocked Admin panel: pre-authorize and open the form.
  useEffect(() => {
    if (router.query.admin === '1' && isAdminUnlocked()) {
      setForm(prev => ({ ...prev, authId: ADMIN_PASSWORD }))
      setShowForm(true)
    } else {
      setShowForm(false)
    }
  }, [router.query.admin, adminUnlocked])

  const handleAdd = async () => {
    if (!form.title.trim() || !form.message.trim()) return
    setSaving(true)
    try {
      await addNotification({ title: form.title.trim(), message: form.message.trim(), targetDate: form.targetDate || null, authId: form.authId.trim() })
      setForm({ title: '', message: '', targetDate: '', authId: router.query.admin === '1' ? ADMIN_PASSWORD : '' })
      setShowForm(false)
      const data = await fetchNotifications()
      setNotifs(data)
    } catch (e) {
      alert('Failed to add: ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-green-50">
      <Head>
        <title>{t('Notifications', 'ସୂଚନା')} — San Satsole</title>
      </Head>

      <div className="bg-emerald-800 text-white border-b border-emerald-700/60 px-4 py-3 shadow-sm sticky top-0 z-30">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href={canAdd ? '/admin' : '/'} className="text-emerald-100 hover:text-white">
              <span className="material-icons-outlined text-2xl">arrow_back</span>
            </Link>
            <h1 className="text-lg font-bold text-white">{t('Notifications', 'ସୂଚନା')}</h1>
          </div>
          {canAdd && (
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-white rounded-lg px-3 py-1.5 hover:bg-emerald-50 transition-colors shadow-sm"
            >
              <span className="material-icons-outlined text-base">add</span>
              {t('Add', 'ଯୋଡନ୍ତୁ')}
            </button>
          )}
        </div>
      </div>

      <main className="max-w-md mx-auto px-4 pt-3 space-y-3 pb-24">
        {loading ? (
          <p className="text-center text-gray-400 text-sm py-10">{t('Loading...', 'ଲୋଡ୍ ହେଉଛି...')}</p>
        ) : notifs.length === 0 ? (
          <p className="text-center text-gray-400 text-sm py-10">{t('No notifications yet', 'ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ସୂଚନା ନାହିଁ')}</p>
        ) : (
          notifs.map((n, i) => (
            <div key={n.id || i} className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-3 shadow-sm">
              <span className="material-icons-outlined text-amber-600 mt-0.5 shrink-0">campaign</span>
              <div className="flex-1">
                <div className="flex justify-between items-start gap-2">
                  <span className="text-xs font-bold text-amber-800 uppercase tracking-wide">{n.title}</span>
                  <span className="text-[10px] text-white font-mono font-bold shrink-0 bg-amber-600 px-2 py-0.5 rounded-lg whitespace-nowrap">
                    {n.targetDate
                      ? new Date(n.targetDate).toLocaleDateString()
                      : n.date?.toDate?.()
                        ? new Date(n.date.toDate()).toLocaleDateString()
                        : n.date?.seconds
                          ? new Date(n.date.seconds * 1000).toLocaleDateString()
                          : n.date
                            ? new Date(n.date).toLocaleDateString()
                            : ''}
                  </span>
                </div>
                <p className="text-xs text-amber-900 mt-1 leading-relaxed whitespace-pre-wrap">{n.message}</p>
              </div>
            </div>
          ))
        )}
      </main>

      {canAdd && showForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-xl" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-800 mb-4">{t('New Notification', 'ନୂଆ ସୂଚନା')}</h2>
            <OfflineWriteNotice t={t} className="mb-3" />
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Authorization ID', 'ଅଥରାଇଜେସନ୍ ID')}</label>
                <input type="password" inputMode="numeric" value={form.authId} onChange={e => setForm(p => ({ ...p, authId: e.target.value }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('Enter authorization ID', 'ଅଥରାଇଜେସନ୍ ID ଦିଅନ୍ତୁ')} />
                {form.authId && !isAdminPassword(form.authId) && <p className="text-[10px] text-red-500 mt-1">{t('Invalid authorization ID', 'ଅବୈଧ ଅଥରାଇଜେସନ୍ ID')}</p>}
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Title', 'ଶୀର୍ଷକ')}</label>
                <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" placeholder={t('Enter title', 'ଶୀର୍ଷକ ଦିଅନ୍ତୁ')} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Message', 'ବାର୍ତ୍ତା')}</label>
                <textarea value={form.message} onChange={e => setForm(p => ({ ...p, message: e.target.value }))} rows={4} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none" placeholder={t('Enter message', 'ବାର୍ତ୍ତା ଦିଅନ୍ତୁ')} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('Target Date', 'ଲକ୍ଷ୍ୟ ତାରିଖ')}</label>
                <input type="date" min={today} value={form.targetDate} onChange={e => setForm(p => ({ ...p, targetDate: e.target.value }))} className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" />
              </div>
            </div>
            <div className="mt-4 flex gap-3">
              <button onClick={() => setShowForm(false)} className="flex-1 py-2.5 border border-gray-200 text-gray-600 font-semibold text-sm rounded-xl hover:bg-gray-50 transition-colors">{t('Cancel', 'ବାତିଲ')}</button>
              <button onClick={handleAdd} disabled={!isOnline || saving || !form.title.trim() || !form.message.trim() || !isAdminPassword(form.authId)} className="flex-1 py-2.5 bg-emerald-700 text-white font-semibold text-sm rounded-xl hover:bg-emerald-800 transition-colors disabled:opacity-50">{saving ? t('Saving...', 'ସେଭ୍ ହେଉଛି...') : t('Post', 'ପୋଷ୍ଟ')}</button>
            </div>
          </div>
        </div>
      )}

      <BottomNav lang={lang} t={t} />
    </div>
  )
}
