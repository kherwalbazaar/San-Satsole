import Head from 'next/head'
import Link from 'next/link'
import { useState, useEffect } from 'react'
import { fetchVillageStats, getCachedVillageStatsSync } from '../lib/stats'
import { fetchNotifications, getCachedNotificationsSync } from '../lib/notifications'
import { fetchAllLeaders, getCachedLeadersSync, DEFAULT_LEADERS } from '../lib/leaders'
import { getFamilyCardTheme } from '../components/cardStyles'
import { getInitials } from '../lib/adminCatalog'
import BottomNav from '../components/BottomNav'
import { SidebarButton } from '../components/Sidebar'

export default function Home() {
  const [lang, setLang] = useState('en')

  useEffect(() => {
    const saved = sessionStorage.getItem('lang')
    if (saved) setLang(saved)
  }, [])
  const [stats, setStats] = useState(null)
  const [leaders, setLeaders] = useState(DEFAULT_LEADERS)
  const [notifications, setNotifications] = useState([])
  const [mounted, setMounted] = useState(false)
  const t = (en, od) => lang === 'en' ? en : od

  useEffect(() => {
    setMounted(true)
    const cachedStats = getCachedVillageStatsSync()
    if (cachedStats) setStats(cachedStats)
    const cachedLeaders = getCachedLeadersSync()
    if (cachedLeaders) setLeaders(cachedLeaders)
    const cachedNotifs = getCachedNotificationsSync()
    if (Array.isArray(cachedNotifs)) setNotifications(cachedNotifs)
    fetchVillageStats().then(setStats).catch(() => {})
    fetchAllLeaders().then(setLeaders).catch(() => {})
  }, [])

  useEffect(() => {
    if (mounted) {
      fetchNotifications().then(setNotifications).catch(() => {})
    }
  }, [mounted])

  const [unseenCount, setUnseenCount] = useState(0)

  useEffect(() => {
    const seenIds = JSON.parse(localStorage.getItem('seenNotifs') || '[]')
    const count = notifications.filter(n => {
      if (seenIds.includes(n.id)) return false
      return n.targetDate && new Date(n.targetDate) >= new Date(new Date().toDateString())
    }).length
    setUnseenCount(count)
  }, [notifications])

  const markSeen = () => {
    const ids = notifications.map(n => n.id).filter(Boolean)
    localStorage.setItem('seenNotifs', JSON.stringify(ids))
    setUnseenCount(0)
  }

  return (
    <div className="min-h-screen bg-green-50">
      <Head>
        <title>SATSOLE — Village Dashboard</title>
      </Head>

      <div className="bg-emerald-800 text-white border-b border-emerald-700/60 px-4 py-3 shadow-sm sticky top-0 z-30">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SidebarButton className="!text-emerald-100 hover:!text-white" />
            <h1 className="text-lg font-bold text-white">{t('Dashboard', 'ଡ୍ୟାସବୋର୍ଡ')}</h1>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/notifications" onClick={markSeen} className="relative">
              <span className="material-icons-outlined text-2xl text-emerald-100 hover:text-white transition-colors">notifications</span>
              {unseenCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[9px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 shadow-sm">{unseenCount > 9 ? '9+' : unseenCount}</span>
              )}
            </Link>
            <button
              onClick={() => { const next = lang === 'en' ? 'od' : 'en'; setLang(next); sessionStorage.setItem('lang', next); }}
              className="text-xs font-semibold text-white bg-emerald-700 border border-emerald-500/60 rounded-lg px-3 py-1.5 hover:bg-emerald-600 transition-colors"
            >
              {lang === 'en' ? 'ଓଡ଼ିଆ' : 'English'}
            </button>
          </div>
        </div>
      </div>

      <div className="bg-emerald-800 text-white px-6 pt-3 pb-8 rounded-b-[2.5rem] shadow-lg relative">
        <div className="max-w-md mx-auto flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">San Satsole</h1>
            <p className="text-green-200 text-sm mt-0.5 font-medium flex items-center gap-1">
              <span className="material-icons-outlined text-sm">location_on</span> {t('Booth No. 261', 'ବୁଥ୍ ନଂ ୨୬୧')}
            </p>
          </div>

          <img src="/village.png" alt="Village" className="w-24 h-24 rounded-full object-cover shadow-md border-2 border-white" />
        </div>

        <div className="max-w-md mx-auto grid grid-cols-5 gap-1 mt-4 bg-emerald-950/40 border border-white/10 rounded-2xl px-2 py-3 backdrop-blur-md">
          <div className="text-center border-r border-white/10 px-1">
            <p className="text-base sm:text-lg font-bold tabular-nums">{stats ? (stats.families ?? 0).toLocaleString('en-US') : '...'}</p>
            <p className="text-[9px] sm:text-[10px] text-green-200 uppercase tracking-wider font-semibold mt-1 leading-tight">{t('Family', 'ପରିବାର')}</p>
          </div>
          <div className="text-center border-r border-white/10 px-1">
            <p className="text-base sm:text-lg font-bold tabular-nums">{stats ? (stats.population ?? 0).toLocaleString('en-US') : '...'}</p>
            <p className="text-[9px] sm:text-[10px] text-green-200 uppercase tracking-wider font-semibold mt-1 leading-tight">{t('Population', 'ଜନସଂଖ୍ୟା')}</p>
          </div>
          <div className="text-center border-r border-white/10 px-1">
            <p className="text-base sm:text-lg font-bold tabular-nums">{stats ? (stats.voters ?? 0).toLocaleString('en-US') : '...'}</p>
            <p className="text-[9px] sm:text-[10px] text-green-200 uppercase tracking-wider font-semibold mt-1 leading-tight">{t('Total Voter', 'ମୋଟ ଭୋଟର')}</p>
          </div>
          <div className="text-center border-r border-white/10 px-1">
            <p className="text-base sm:text-lg font-bold tabular-nums">{stats ? (stats.male ?? 0).toLocaleString('en-US') : '...'}</p>
            <p className="text-[9px] sm:text-[10px] text-green-200 uppercase tracking-wider font-semibold mt-1 leading-tight">{t('Male', 'ପୁରୁଷ')}</p>
          </div>
          <div className="text-center px-1">
            <p className="text-base sm:text-lg font-bold tabular-nums">{stats ? (stats.female ?? 0).toLocaleString('en-US') : '...'}</p>
            <p className="text-[9px] sm:text-[10px] text-green-200 uppercase tracking-wider font-semibold mt-1 leading-tight">{t('Female', 'ମହିଳା')}</p>
          </div>
        </div>

      </div>

      <main className="max-w-md mx-auto px-4 mt-4 relative z-10 space-y-5 pb-24">
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest">{t('Village Leadership', 'ଗାଁ ନେତୃତ୍ୱ')}</h2>
            <Link href="/leadership" className="text-xs font-semibold text-emerald-700 hover:underline">{t('View All', 'ସବୁ ଦେଖନ୍ତୁ')}</Link>
          </div>
          <p className="text-xs text-gray-400 px-1 -mt-2">{t('Dedicated leaders working for the welfare and development of our village.', 'ଆମ ଗାଁର କଲ୍ୟାଣ ଓ ବିକାଶ ପାଇଁ କାର୍ଯ୍ୟ କରୁଥିବା ଉତ୍ସର୍ଗୀକୃତ ନେତା।')}</p>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide -mx-4 px-4 snap-x snap-mandatory">
            {leaders.map((leader, i) => {
              const cardTheme = getFamilyCardTheme()
              return (
                <div key={leader.id || i} className={`${cardTheme.card} p-4 rounded-2xl border shadow-sm text-center min-w-[160px] snap-start shrink-0 transition-all`}>
                  <div className={`w-16 h-16 rounded-full bg-gradient-to-r ${cardTheme.avatar} flex items-center justify-center text-white text-lg font-bold shadow-sm mx-auto ring-2 ${cardTheme.ring}`}>
                    {leader.initials || getInitials(leader.name)}
                  </div>
                  <p className="text-sm font-bold text-gray-800 mt-2 truncate">{leader.name}</p>
                  <p className={`text-[10px] font-semibold ${cardTheme.badge} rounded-full px-2.5 py-0.5 inline-block mt-1`}>{leader.role}</p>
                </div>
              )
            })}
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest">{t('Village Directory', 'ଗାଁ ବିବରଣୀ')}</h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { href: '/families', icon: 'diversity_3', title: t('Families', 'ପରିବାର'), sub: `${stats ? (stats.families ?? 0) : '...'} ${t('Households', 'ପରିବାର')}` },
              { href: '/people', icon: 'groups', title: t('People', 'ଲୋକ'), sub: `${stats ? (stats.voters ?? 0) : '...'} ${t('Voters (18+)', 'ଭୋଟର (୧୮+)')}` },
              { href: '/leadership', icon: 'military_tech', title: t('Leadership', 'ନେତୃତ୍ୱ'), sub: `${leaders.length} ${t('Leaders', 'ନେତା')}` },
              { href: '/notifications', icon: 'campaign', title: t('Notices', 'ସୂଚନା'), sub: `${notifications.length} ${t('Updates', 'ଅପଡେଟ୍')}` },
            ].map((item) => {
              const cardTheme = getFamilyCardTheme()
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={item.href === '/notifications' ? markSeen : undefined}
                  className={`${cardTheme.card} p-4 rounded-2xl border shadow-sm hover:shadow-md transition-all flex items-center gap-3`}
                >
                  <div className={`w-11 h-11 rounded-xl bg-gradient-to-r ${cardTheme.avatar} flex items-center justify-center text-white shrink-0 shadow-sm`}>
                    <span className="material-icons-outlined text-xl">{item.icon}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-800 truncate">{item.title}</p>
                    <p className="text-[11px] font-semibold text-gray-500 truncate mt-0.5">{item.sub}</p>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>

        <div className="bg-emerald-900 text-white rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-200">{t('About Village', 'ଗାଁ ପରିଚୟ')}</p>
            <p className="text-sm font-bold mt-0.5">San Satsole</p>
            <p className="text-xs text-emerald-100/90 mt-0.5">{t('San Satsole, Karakachia, Khunta, Mayurbhanj', 'ସାନ ସାତଶୋଳ, କରକାଚିଆ, ଖୁଣ୍ଟା, ମୟୂରଭଞ୍ଜ')}</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
            <span className="material-icons-outlined text-2xl text-emerald-200">location_city</span>
          </div>
        </div>
      </main>

      <BottomNav lang={lang} t={t} />
    </div>
  )
}
