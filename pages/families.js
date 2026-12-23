import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useState, useEffect } from 'react'
import { fetchAllFamilies, getCachedFamiliesSync } from '../lib/families'
import { useAdminUnlocked } from '../lib/admin'
import BottomNav from '../components/BottomNav'
import { getFamilyCardTheme } from '../components/cardStyles'

export default function Families() {
  const router = useRouter()
  const adminUnlocked = useAdminUnlocked()
  const canAdd = adminUnlocked && router.query.admin === '1'
  const [lang, setLang] = useState('en')
  const [searchQuery, setSearchQuery] = useState('')
  const [families, setFamilies] = useState([])
  const [loading, setLoading] = useState(true)
  const t = (en, od) => lang === 'en' ? en : od

  useEffect(() => {
    const cached = getCachedFamiliesSync()
    if (Array.isArray(cached)) {
      setFamilies(cached)
      setLoading(false)
    }
    fetchAllFamilies().then(data => {
      setFamilies(data)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    const saved = sessionStorage.getItem('lang')
    if (saved) setLang(saved)
  }, [])

  return (
    <div className="min-h-screen bg-green-50">
      <Head>
        <title>Families — San Satsole</title>
      </Head>

      <div className="bg-emerald-800 text-white border-b border-emerald-700/60 px-4 py-3 shadow-sm sticky top-0 z-30">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href={canAdd ? '/admin' : '/'} className="text-emerald-100 hover:text-white">
              <span className="material-icons-outlined text-2xl">arrow_back</span>
            </Link>
            <h1 className="text-lg font-bold text-white">{t('Families', 'ପରିବାର')}</h1>
          </div>
          {canAdd && (
            <Link
              href="/add-family?admin=1"
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-white rounded-lg px-3 py-1.5 hover:bg-emerald-50 transition-colors shadow-sm"
            >
              <span className="material-icons-outlined text-base">add</span>
              {t('Add', 'ଯୋଡନ୍ତୁ')}
            </Link>
          )}
        </div>
      </div>

      <div className="bg-emerald-800 text-white px-6 pt-6 pb-10 rounded-b-[2.5rem] shadow-lg">
        <div className="max-w-md mx-auto text-center">
          <p className="text-3xl font-bold">{loading ? '...' : families.length}</p>
          <p className="text-green-200 text-sm mt-1 font-medium">{t('Total Families', 'ମୋଟ ପରିବାର')}</p>
        </div>
      </div>

      <main className="max-w-md mx-auto px-4 -mt-4 relative z-10 space-y-4 pb-24">
        <div className="relative">
          <span className="material-icons-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg">search</span>
          <input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            placeholder={t('Search by name or family ID...', 'ନାମ କିମ୍ବା ପରିବାର ID ଦ୍ୱାରା ଖୋଜନ୍ତୁ...')}
          />
        </div>
        {!loading && families.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-3">
            <div className="flex justify-between text-center">
              <div className="flex-1 border-r border-gray-100">
                <p className="text-base font-bold text-gray-800">{families.reduce((s, f) => s + (f.stats?.members || 0), 0)}</p>
                <span className="text-[10px] text-gray-400">{t('Population', 'ଜନସଂଖ୍ୟା')}</span>
              </div>
              <div className="flex-1 border-r border-gray-100">
                <p className="text-base font-bold text-gray-800">{families.length}</p>
                <span className="text-[10px] text-gray-400">{t('Families', 'ପରିବାର')}</span>
              </div>
              <div className="flex-1 border-r border-gray-100">
                <p className="text-base font-bold text-gray-800">{families.reduce((s, f) => s + (f.stats?.male || 0), 0)}</p>
                <span className="text-[10px] text-gray-400">{t('Male', 'ପୁରୁଷ')}</span>
              </div>
              <div className="flex-1">
                <p className="text-base font-bold text-gray-800">{families.reduce((s, f) => s + (f.stats?.female || 0), 0)}</p>
                <span className="text-[10px] text-gray-400">{t('Female', 'ମହିଳା')}</span>
              </div>
            </div>
          </div>
        )}
        {loading ? (
          <div className="text-center text-gray-400 text-sm py-10">{t('Loading...', 'ଲୋଡ୍ ହେଉଛି...')}</div>
        ) : families.length === 0 ? (
          <div className="text-center text-gray-400 text-sm py-10">{t('No families found', 'କୌଣସି ପରିବାର ମିଳିଲା ନାହିଁ')}</div>
        ) : <div className="space-y-6">{families.filter(f => (f.headName && f.headName.toLowerCase().includes(searchQuery.toLowerCase())) || (f.familyId && f.familyId.toLowerCase().includes(searchQuery.toLowerCase())) || (f.houseNo && f.houseNo.toLowerCase().includes(searchQuery.toLowerCase())) || (f.serialNo && String(f.serialNo).toLowerCase().includes(searchQuery.toLowerCase())) || (f.religion && f.religion.toLowerCase().includes(searchQuery.toLowerCase())) || (f.mobile && String(f.mobile).includes(searchQuery.replace(/\s+/g, '')))).map((family) => {
          const theme = getFamilyCardTheme(family)
          return (
          <Link key={family.id} href={`/family/${family.id}${canAdd ? '?admin=1' : ''}`}>
            <div className={`${theme.card} rounded-2xl border-2 shadow-sm p-3.5 transition-all cursor-pointer`}>
              <div className="flex justify-between items-start gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-800">{family.headName} <span className={`inline-block ${theme.badge} font-medium px-2 py-0.5 rounded-lg text-[10px]`}>Head</span></p>
                  {family.mobile && (
                    <p className="text-xs text-gray-600 mt-0.5 font-mono">{family.mobile}</p>
                  )}
                </div>
                <span className="material-icons-outlined text-gray-500 text-sm bg-white/80 rounded-full p-1 mt-1 shrink-0">chevron_right</span>
              </div>
              <div className="mt-1.5 text-xs text-gray-600">
                {family.stats.members} {t('Members', 'ସଦସ୍ୟ')}{family.houseNo ? <><span className="text-gray-300 mx-1">.</span><span className="font-mono">{t('House', 'ଘର')}: {family.houseNo}</span></> : null}{family.serialNo ? <><span className="text-gray-300 mx-1">.</span><span className="font-mono">{t('Booth Sl', 'ବୁଥ୍ କ୍ର.')}: {family.serialNo}</span></> : null}{family.religion ? <><span className="text-gray-300 mx-1">.</span><span>{family.religion}</span></> : null}
              </div>
            </div>
          </Link>
          )
        })}</div>}
      </main>

      <BottomNav lang={lang} t={t} />
    </div>
  )
}
