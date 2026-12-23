import Link from 'next/link'
import { useRouter } from 'next/router'
import { useState, useEffect } from 'react'
import { fetchVillageStats, getCachedVillageStatsSync } from '../lib/stats'
import { lockAdminSession } from '../lib/admin'

const OPEN_EVENT = 'san-satsole:open-sidebar'

export function SidebarButton({ className = '' }) {
  return (
    <button
      type="button"
      aria-label="Open menu"
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
      className={`text-gray-500 hover:text-emerald-700 transition-colors shrink-0 ${className}`}
    >
      <span className="material-icons-outlined text-2xl">menu</span>
    </button>
  )
}

export default function Sidebar() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [lang, setLang] = useState('en')
  const [stats, setStats] = useState(null)
  const t = (en, od) => lang === 'en' ? en : od

  useEffect(() => {
    const openHandler = () => {
      const saved = sessionStorage.getItem('lang')
      setLang(saved || 'en')
      setOpen(true)
    }
    window.addEventListener(OPEN_EVENT, openHandler)
    return () => window.removeEventListener(OPEN_EVENT, openHandler)
  }, [])

  useEffect(() => {
    if (!open) return
    const cachedStats = getCachedVillageStatsSync()
    if (cachedStats) setStats(cachedStats)
    fetchVillageStats().then(setStats).catch(() => {})
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [open])

  useEffect(() => {
    const close = () => setOpen(false)
    router.events.on('routeChangeComplete', close)
    return () => router.events.off('routeChangeComplete', close)
  }, [router.events])

  const items = [
    { href: '/', icon: 'home', label: t('Dashboard', 'ଡ୍ୟାସବୋର୍ଡ'), match: router.pathname === '/' },
    { href: '/booth', icon: 'how_to_vote', label: t('Election Booth', 'ନିର୍ବାଚନ ବୁଥ୍'), match: router.pathname.startsWith('/booth') },
    { href: '/families', icon: 'diversity_3', label: t('Families', 'ପରିବାର'), match: router.pathname.startsWith('/families') || router.pathname.startsWith('/family') || router.pathname === '/add-family' },
    { href: '/people', icon: 'person', label: t('People', 'ଲୋକ'), match: router.pathname === '/people' },
    { href: '/leadership', icon: 'groups', label: t('Village Leadership', 'ଗାଁ ନେତୃତ୍ୱ'), match: router.pathname === '/leadership' },
    { href: '/notifications', icon: 'campaign', label: t('Notifications', 'ସୂଚନା'), match: router.pathname === '/notifications' },
    { href: '/admin', icon: 'admin_panel_settings', label: t('Admin', 'ଆଡମିନ୍'), match: router.pathname === '/admin' || router.pathname.startsWith('/admin/') || router.pathname === '/more' },
  ]

  const statCards = [
    { icon: 'groups', label: t('Population', 'ଜନସଂଖ୍ୟା'), value: stats?.population },
    { icon: 'diversity_3', label: t('Families', 'ପରିବାର'), value: stats?.families },
    { icon: 'school', label: t('Students', 'ଛାତ୍ରଛାତ୍ରୀ'), value: stats?.students },
    { icon: 'work', label: t('Employees', 'କର୍ମଚାରୀ'), value: stats?.employees },
    { icon: 'man', label: t('Male', 'ପୁରୁଷ'), value: stats?.male },
    { icon: 'woman', label: t('Female', 'ମହିଳା'), value: stats?.female },
  ]

  const details = [
    { icon: 'how_to_vote', label: t('Booth No.', 'ବୁଥ୍ ନଂ'), value: '261' },
    { icon: 'map', label: t('Block', 'ବ୍ଲକ'), value: 'Khunta' },
    { icon: 'location_city', label: t('District', 'ଜିଲ୍ଲା'), value: 'Mayurbhanj' },
    { icon: 'public', label: t('State', 'ରାଜ୍ୟ'), value: 'Odisha' },
  ]

  return (
    <>
      <div
        onClick={() => setOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 bg-black/50 z-[55] transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t('Village menu', 'ଗାଁ ମେନୁ')}
        aria-hidden={!open}
        className={`fixed top-0 left-0 bottom-0 w-72 max-w-[85vw] bg-white shadow-2xl z-[60] flex flex-col transform transition-transform duration-300 ease-in-out ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="bg-emerald-800 text-white px-5 pt-5 pb-5 shrink-0">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <img src="/village.png" alt="San Satsole" className="w-14 h-14 rounded-full object-cover border-2 border-white shadow-md shrink-0" />
              <div>
                <h2 className="text-lg font-bold leading-tight">San Satsole</h2>
                <p className="text-green-200 text-xs font-medium flex items-center gap-1 mt-0.5">
                  <span className="material-icons-outlined text-sm">location_on</span>
                  {t('Booth No. 261', 'ବୁଥ୍ ନଂ ୨୬୧')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="text-green-100 hover:text-white transition-colors"
            >
              <span className="material-icons-outlined text-2xl">close</span>
            </button>
          </div>
          <p className="text-[11px] text-green-200/90 mt-3 leading-relaxed">
            {t('San Satsole, Karakachia, Khunta, Mayurbhanj', 'ସାନ ସାତଶୋଳ, କରକାଚିଆ, ଖୁଣ୍ଟା, ମୟୂରଭଞ୍ଜ')}
          </p>
        </div>

        <div className="flex-1 overflow-y-auto">
          <nav className="px-4 pt-4 pb-2">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1 mb-2">{t('Menu', 'ମେନୁ')}</p>
            <div className="space-y-1">
              {items.map((item, i) => (
                <Link
                  key={i}
                  href={item.href}
                  onClick={() => {
                    if (item.href === '/admin') lockAdminSession()
                    setOpen(false)
                  }}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${item.match ? 'bg-emerald-700 text-white shadow-sm' : 'text-gray-600 hover:bg-emerald-50 hover:text-emerald-700'}`}
                >
                  <span className="material-icons-outlined text-xl">{item.icon}</span>
                  <span className="flex-1">{item.label}</span>
                  <span className="material-icons-outlined text-base opacity-60">chevron_right</span>
                </Link>
              ))}
            </div>
          </nav>

          <div className="px-4 pt-4">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">{t('Village at a Glance', 'ଗାଁ ଏକ ନଜରରେ')}</p>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {statCards.map((s, i) => (
                <div key={i} className="bg-emerald-50/70 border border-emerald-100 rounded-xl px-3 py-2.5">
                  <span className="material-icons-outlined text-emerald-600 text-base">{s.icon}</span>
                  <p className="text-base font-bold text-gray-800 leading-tight mt-0.5">
                    {s.value !== undefined && s.value !== null ? s.value.toLocaleString('en-US') : '...'}
                  </p>
                  <p className="text-[10px] text-gray-500 font-medium mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="px-4 pt-5 pb-4">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">{t('Village Details', 'ଗାଁ ବିବରଣୀ')}</p>
            <div className="mt-2 rounded-2xl bg-gray-50 border border-gray-100 divide-y divide-gray-100">
              {details.map((d, i) => (
                <div key={i} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="material-icons-outlined text-emerald-600 text-lg">{d.icon}</span>
                  <span className="text-xs text-gray-500 flex-1">{d.label}</span>
                  <span className="text-xs font-semibold text-gray-800">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-gray-100 shrink-0">
          <p className="text-[10px] text-gray-400 text-center leading-relaxed">
            {t('San Satsole Village Information System', 'ସାନ୍ ସାଟସୋଲେ ଗାଁ ସୂଚନା ପ୍ରଣାଳୀ')}
          </p>
        </div>
      </aside>
    </>
  )
}
