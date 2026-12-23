import Head from 'next/head'
import Link from 'next/link'
import { useState, useEffect, useMemo } from 'react'
import AdminGate from '../../components/AdminGate'
import BottomNav from '../../components/BottomNav'
import { fetchAllFamilies, getCachedFamiliesSync } from '../../lib/families'
import { memberCountOf } from '../../lib/adminCatalog'

function AdminPanel({ t, onLock }) {
  const [families, setFamilies] = useState(null)

  useEffect(() => {
    let active = true
    const cached = getCachedFamiliesSync()
    if (Array.isArray(cached)) setFamilies(cached)
    fetchAllFamilies()
      .then(data => { if (active) setFamilies(data) })
      .catch(() => { if (active) setFamilies(prev => prev || []) })
    return () => { active = false }
  }, [])

  const totalMembers = useMemo(
    () => (families || []).reduce((sum, f) => sum + memberCountOf(f), 0),
    [families]
  )

  const unmappedCount = useMemo(() => {
    let count = 0
    for (const f of families || []) {
      const hasHead = f.hasHead !== false && (f.familyMembers || []).some(m => m.role === 'Head')
      for (const m of f.familyMembers || []) {
        if (m.unmapped === true || !hasHead) count++
      }
    }
    return count
  }, [families])

  const manageItems = [
    {
      href: '/admin/excel',
      icon: 'table_view',
      label: t('Export & Import Members (Excel)', 'ସଦସ୍ୟ Excel ରପ୍ତାନି ଓ ଆମଦାନୀ'),
      desc: t('Download or upload member list as .xlsx file', '.xlsx ଫାଇଲ୍ ମାଧ୍ୟମରେ ସଦସ୍ୟ ତାଲିକା ରପ୍ତାନି ଓ ଆମଦାନୀ କରନ୍ତୁ'),
    },
    {
      href: '/admin/leaders',
      icon: 'groups',
      label: t('Village Leaders', 'ଗାଁ ନେତୃତ୍ୱ'),
      desc: t('Add, edit and remove village leaders', 'ଗାଁ ନେତାଙ୍କୁ ଯୋଡନ୍ତୁ, ସମ୍ପାଦନା ଓ ହଟାନ୍ତୁ'),
    },
    {
      href: '/notifications?admin=1',
      icon: 'campaign',
      label: t('Post Notification', 'ସୂଚନା ପୋଷ୍ଟ କରନ୍ତୁ'),
      desc: t('Publish an announcement to the village', 'ଗାଁ ପାଇଁ ଏକ ଘୋଷଣା ପ୍ରକାଶ କରନ୍ତୁ'),
    },
    {
      href: '/families?admin=1',
      icon: 'diversity_3',
      label: t('View Families', 'ପରିବାର ଦେଖନ୍ତୁ'),
      desc: t('Browse all registered families', 'ସମସ୍ତ ପଞ୍ଜୀକୃତ ପରିବାର ଦେଖନ୍ତୁ'),
    },
    {
      href: '/people?admin=1',
      icon: 'person',
      label: t('View People', 'ଲୋକ ଦେଖନ୍ତୁ'),
      desc: t('Browse all family members', 'ସମସ୍ତ ପରିବାର ସଦସ୍ୟଙ୍କୁ ଦେଖନ୍ତୁ'),
    },
  ]

  return (
    <div className="space-y-5">
      <section className="bg-emerald-800 text-white rounded-2xl p-5 shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <span className="material-icons-outlined text-2xl">admin_panel_settings</span>
            </div>
            <div className="min-w-0">
              <p className="text-green-200 text-[10px] font-bold uppercase tracking-widest">
                {t('Admin Access Granted', 'ଆଡମିନ୍ ପ୍ରବେଶ ମିଳିଛି')}
              </p>
              <h2 className="text-xl font-bold leading-tight">{t('Welcome, Admin', 'ସ୍ୱାଗତ, ଆଡମିନ୍')}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onLock}
            aria-label={t('Logout from admin panel', 'ଆଡମିନ୍ ପ୍ୟାନେଲ୍‌ରୁ ଲଗଆଉଟ୍ କରନ୍ତୁ')}
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-semibold transition-colors"
          >
            <span className="material-icons-outlined text-base">logout</span>
            {t('Logout', 'ଲଗଆଉଟ୍')}
          </button>
        </div>

        <p className="text-green-100/90 text-xs mt-3 leading-relaxed">
          {t(
            'Manage village families and members, publish notifications and view records from one place.',
            'ଏକ ସ୍ଥାନରୁ ପରିବାର ଓ ସଦସ୍ୟ ପରିଚାଳନା କରନ୍ତୁ, ସୂଚନା ପ୍ରକାଶ କରନ୍ତୁ ଓ ଗାଁ ତଥ୍ୟ ଦେଖନ୍ତୁ।'
          )}
        </p>

        <div className="grid grid-cols-2 gap-3 mt-4">
          <div className="bg-white/10 border border-white/15 rounded-xl px-3 py-2.5">
            <p className="text-xl font-bold leading-none tabular-nums">{families === null ? '…' : families.length}</p>
            <p className="text-[10px] text-green-200 font-semibold mt-1">{t('Registered Families', 'ପଞ୍ଜୀକୃତ ପରିବାର')}</p>
          </div>
          <div className="bg-white/10 border border-white/15 rounded-xl px-3 py-2.5">
            <p className="text-xl font-bold leading-none tabular-nums">{families === null ? '…' : totalMembers}</p>
            <p className="text-[10px] text-green-200 font-semibold mt-1">{t('Total Members', 'ମୋଟ ସଦସ୍ୟ')}</p>
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1 mb-2">
          {t('Quick Actions', 'ଦ୍ରୁତ କାର୍ଯ୍ୟ')}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Link
            href="/admin/families"
            className="bg-gradient-to-r from-[#fff5eb] via-white to-[#edf7ef] rounded-2xl border border-amber-200/80 shadow-sm p-4 hover:border-emerald-400 hover:shadow transition-all flex items-center gap-3"
          >
            <span className="w-11 h-11 rounded-xl bg-gradient-to-r from-orange-500 to-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <span className="material-icons-outlined text-2xl">group_add</span>
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-bold text-gray-800">{t('Family', 'ପରିବାର')}</span>
              <span className="block text-[11px] text-gray-600 mt-0.5 leading-snug">
                {t('View all families & add new family', 'ସମସ୍ତ ପରିବାର ଦେଖନ୍ତୁ ଓ ନୂଆ ପରିବାର ଯୋଡନ୍ତୁ')}
              </span>
            </span>
            <span className="material-icons-outlined text-gray-500 text-lg shrink-0">chevron_right</span>
          </Link>

          <Link
            href="/admin/members"
            className="bg-gradient-to-r from-[#fff5eb] via-white to-[#edf7ef] rounded-2xl border border-amber-200/80 shadow-sm p-4 hover:border-emerald-400 hover:shadow transition-all flex items-center gap-3"
          >
            <span className="w-11 h-11 rounded-xl bg-gradient-to-r from-orange-500 to-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <span className="material-icons-outlined text-2xl">person_add</span>
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-bold text-gray-800">{t('Member', 'ସଦସ୍ୟ')}</span>
              <span className="block text-[11px] text-gray-600 mt-0.5 leading-snug">
                {t('View all members & add new member', 'ସମସ୍ତ ସଦସ୍ୟ ଦେଖନ୍ତୁ ଓ ନୂଆ ସଦସ୍ୟ ଯୋଡନ୍ତୁ')}
              </span>
            </span>
            <span className="material-icons-outlined text-gray-500 text-lg shrink-0">chevron_right</span>
          </Link>

          <Link
            href="/admin/unmapping"
            className="bg-gradient-to-r from-[#fff5eb] via-white to-[#edf7ef] rounded-2xl border border-amber-200/80 shadow-sm p-4 hover:border-emerald-400 hover:shadow transition-all flex items-center gap-3 sm:col-span-2"
          >
            <span className="w-11 h-11 rounded-xl bg-gradient-to-r from-orange-500 to-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <span className="material-icons-outlined text-2xl">link_off</span>
            </span>
            <span className="flex-1 min-w-0">
              <span className="flex items-center gap-2">
                <span className="text-sm font-bold text-gray-800">{t('Unmapping', 'ଅନମ୍ୟାପିଂ')}</span>
                {families !== null && unmappedCount > 0 && (
                  <span className="text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
                    {unmappedCount}
                  </span>
                )}
              </span>
              <span className="block text-[11px] text-gray-600 mt-0.5 leading-snug">
                {t('Imported members needing full details & head mapping', 'ସମ୍ପୂର୍ଣ୍ଣ ତଥ୍ୟ ଓ ମୁଖିଆ ମ୍ୟାପିଂ ବାକି ଥିବା ସଦସ୍ୟ')}
              </span>
            </span>
            <span className="material-icons-outlined text-gray-500 text-lg shrink-0">chevron_right</span>
          </Link>
        </div>
      </section>

      <section>
        <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1 mb-2">
          {t('Manage Village', 'ଗାଁ ପରିଚାଳନା')}
        </h3>
        <div className="space-y-2">
          {manageItems.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className="w-full flex items-center gap-3 p-3.5 rounded-xl bg-white border border-gray-100 shadow-sm hover:bg-gray-50 transition-colors text-left"
            >
              <span className="material-icons-outlined text-2xl text-emerald-600">{item.icon}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-800">{item.label}</p>
                <p className="text-xs text-gray-400">{item.desc}</p>
              </div>
              <span className="material-icons-outlined text-gray-300 text-sm">chevron_right</span>
            </Link>
          ))}
        </div>
      </section>

      <button
        type="button"
        onClick={onLock}
        className="w-full py-3 border border-gray-200 text-gray-600 font-semibold text-sm rounded-xl hover:bg-gray-50 transition-colors flex items-center justify-center gap-1.5"
      >
        <span className="material-icons-outlined text-base">logout</span>
        {t('Logout', 'ଲଗଆଉଟ୍')}
      </button>
    </div>
  )
}

export default function AdminPage() {
  const [lang, setLang] = useState('en')
  const t = (en, od) => (lang === 'en' ? en : od)

  useEffect(() => {
    const saved = sessionStorage.getItem('lang')
    if (saved) setLang(saved)
  }, [])

  return (
    <div className="min-h-screen bg-green-50">
      <Head>
        <title>{t('Admin', 'ଆଡମିନ୍')} — San Satsole</title>
      </Head>

      <div className="bg-emerald-800 text-white border-b border-emerald-700/60 px-4 py-3 shadow-sm sticky top-0 z-30">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-emerald-100 hover:text-white" aria-label={t('Back to home', 'ହୋମ୍‌କୁ ଫେରନ୍ତୁ')}>
              <span className="material-icons-outlined text-2xl">arrow_back</span>
            </Link>
            <h1 className="text-lg font-bold text-white">{t('Admin', 'ଆଡମିନ୍')}</h1>
          </div>
          <button
            onClick={() => {
              const next = lang === 'en' ? 'od' : 'en'
              setLang(next)
              sessionStorage.setItem('lang', next)
            }}
            className="text-xs font-semibold text-white bg-emerald-700 border border-emerald-500/60 rounded-lg px-3 py-1.5 hover:bg-emerald-600 transition-colors"
          >
            {lang === 'en' ? 'ଓଡ଼ିଆ' : 'English'}
          </button>
        </div>
      </div>

      <main className="max-w-md mx-auto px-4 pt-5 pb-28">
        <AdminGate t={t}>
          {({ lock }) => <AdminPanel t={t} onLock={lock} />}
        </AdminGate>
      </main>

      <BottomNav lang={lang} t={t} />
    </div>
  )
}
