import Head from 'next/head'
import Link from 'next/link'
import { useState, useEffect } from 'react'
import { fetchAllLeaders, getCachedLeadersSync, DEFAULT_LEADERS } from '../lib/leaders'
import { getFamilyCardTheme } from '../components/cardStyles'
import { getInitials } from '../lib/adminCatalog'

export default function Leadership() {
  const [lang, setLang] = useState('en')
  const [leaders, setLeaders] = useState(DEFAULT_LEADERS)
  const t = (en, od) => lang === 'en' ? en : od

  useEffect(() => {
    const saved = sessionStorage.getItem('lang')
    if (saved) setLang(saved)
    const cached = getCachedLeadersSync()
    if (cached) setLeaders(cached)
    fetchAllLeaders().then(setLeaders).catch(() => {})
  }, [])

  return (
    <div className="min-h-screen bg-green-50">
      <Head>
        <title>{t('Village Leadership', 'ଗାଁ ନେତୃତ୍ୱ')} — San Satsole</title>
      </Head>

      <div className="bg-emerald-800 text-white border-b border-emerald-700/60 px-4 py-3 shadow-sm sticky top-0 z-30">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-emerald-100 hover:text-white">
              <span className="material-icons-outlined text-2xl">arrow_back</span>
            </Link>
            <h1 className="text-lg font-bold text-white">{t('Village Leadership', 'ଗାଁ ନେତୃତ୍ୱ')}</h1>
          </div>
        </div>
      </div>

      <div className="bg-emerald-800 text-white px-6 pt-6 pb-10 rounded-b-[2.5rem] shadow-lg">
        <div className="max-w-md mx-auto text-center">
          <p className="text-3xl font-bold">{leaders.length}</p>
          <p className="text-green-200 text-sm mt-1 font-medium">{t('Village Leaders', 'ଗାଁ ନେତା')}</p>
        </div>
      </div>

      <main className="max-w-md mx-auto px-4 -mt-4 relative z-10 space-y-3 pb-24">
        {leaders.map((leader, i) => {
          const cardTheme = getFamilyCardTheme()
          return (
            <div key={leader.id || i} className={`${cardTheme.card} rounded-2xl border shadow-sm p-4 flex items-center gap-4 transition-all`}>
              <div className={`w-16 h-16 rounded-full bg-gradient-to-r ${cardTheme.avatar} flex items-center justify-center text-white text-lg font-bold shadow-sm shrink-0 ring-2 ${cardTheme.ring}`}>
                {leader.initials || getInitials(leader.name)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-base font-bold text-gray-800 truncate">{leader.name}</p>
                <span className={`text-xs font-semibold ${cardTheme.badge} rounded-full px-3 py-1 inline-block mt-1`}>{leader.role}</span>
                {leader.phone && (
                  <p className="text-xs text-gray-600 font-mono mt-1">{leader.phone}</p>
                )}
              </div>
            </div>
          )
        })}
      </main>
    </div>
  )
}
