import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useState, useEffect } from 'react'
import { fetchAllFamilies, getCachedFamiliesSync } from '../lib/families'
import { useAdminUnlocked } from '../lib/admin'
import BottomNav from '../components/BottomNav'
import { getMemberCardTheme } from '../components/cardStyles'
import MemberAvatar from '../components/MemberAvatar'
import { formatAadhaar, isMinorMember, RELIGION_OPTIONS } from '../lib/adminCatalog'

export default function People() {
  const router = useRouter()
  const adminUnlocked = useAdminUnlocked()
  const viaAdmin = adminUnlocked && router.query.admin === '1'
  const [lang, setLang] = useState('en')
  const [people, setPeople] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const t = (en, od) => lang === 'en' ? en : od

  useEffect(() => {
    const saved = sessionStorage.getItem('lang')
    if (saved) setLang(saved)
  }, [])

  useEffect(() => {
    const toPeopleList = (data) => {
      const list = []
      ;(data || []).forEach(family => {
        ;(family.familyMembers || []).forEach((m, idx) => {
          list.push({
            ...m,
            mobile: m.mobile || (m.role === 'Head' ? family.mobile : ''),
            religion: m.religion || family.religion || '',
            memberIndex: idx,
            familyId: family.familyId,
            guardian: family.headName,
            familyDocId: family.id
          })
        })
      })
      list.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
      return list
    }

    const cached = getCachedFamiliesSync()
    if (Array.isArray(cached)) {
      setPeople(toPeopleList(cached))
      setLoading(false)
    }
    fetchAllFamilies().then(data => {
      setPeople(toPeopleList(data))
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const filtered = search
    ? people.filter(p =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.guardian.toLowerCase().includes(search.toLowerCase()) ||
        (p.mobile && String(p.mobile).includes(search.replace(/\s+/g, ''))) ||
        (p.religion && String(p.religion).toLowerCase().includes(search.trim().toLowerCase())) ||
        (p.serialNo && String(p.serialNo).toLowerCase().includes(search.trim().toLowerCase())) ||
        (p.aadhaar && String(p.aadhaar).includes(search.replace(/\s+/g, ''))) ||
        (p.epicNo && String(p.epicNo).toLowerCase().includes(search.trim().toLowerCase()))
      )
    : people

  return (
    <div className="min-h-screen bg-green-50">
      <Head>
        <title>{t('People', 'ଲୋକ')} — San Satsole</title>
      </Head>

      <div className="bg-emerald-800 text-white border-b border-emerald-700/60 px-4 py-3 shadow-sm sticky top-0 z-30">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href={router.query.admin === '1' ? '/admin' : '/'} className="text-emerald-100 hover:text-white">
              <span className="material-icons-outlined text-2xl">arrow_back</span>
            </Link>
            <h1 className="text-lg font-bold text-white">{t('People', 'ଲୋକ')}</h1>
          </div>
          <button
            onClick={() => { const next = lang === 'en' ? 'od' : 'en'; setLang(next); sessionStorage.setItem('lang', next); }}
            className="text-xs font-semibold text-white bg-emerald-700 border border-emerald-500/60 rounded-lg px-3 py-1.5 hover:bg-emerald-600 transition-colors"
          >
            {lang === 'en' ? 'ଓଡ଼ିଆ' : 'English'}
          </button>
        </div>
      </div>

      <main className="max-w-md mx-auto px-4 pt-3 space-y-3 pb-24">
        <div className="relative">
          <span className="material-icons-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg">search</span>
          <input value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-9 pr-3 py-2.5 bg-gray-100 border-0 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" placeholder={t('Search by name or guardian...', 'ନାମ କିମ୍ବା ଅଭିଭାବକ ଦ୍ଵାରା ଖୋଜନ୍ତୁ...')} />
        </div>

        {loading ? (
          <p className="text-center text-gray-400 text-sm py-10">{t('Loading...', 'ଲୋଡ୍ ହେଉଛି...')}</p>
        ) : filtered.length === 0 ? (
          <p className="text-center text-gray-400 text-sm py-10">{t('No people found', 'କୌଣସି ଲୋକ ମିଳିଲା ନାହିଁ')}</p>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-gray-400 font-medium px-1">{t('Total', 'ମୋଟ')}: {filtered.length}</p>
            {filtered.map((p, i) => {
              const theme = getMemberCardTheme(p)
              const minor = isMinorMember(p)
              const displaySerial = minor ? t('Minor', 'ନାବାଳକ') : p.serialNo
              const displayEpic = minor ? t('Minor', 'ନାବାଳକ') : p.epicNo
              return (
              <Link key={i} href={`/family/${p.familyDocId}/member/${p.memberIndex}?from=people${viaAdmin ? '&admin=1' : ''}`} className={`block ${theme.card} rounded-2xl border shadow-sm p-3 transition-all`}>
                <div className="flex items-center gap-3">
                  <MemberAvatar
                    photoUrl={p.photoUrl}
                    name={p.name}
                    initials={p.initials}
                    gradientClass={theme.avatar}
                    ringClass={theme.ring}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-gray-800">{p.name}</p>
                    <p className="text-[11px] text-gray-600 mt-0.5">
                      {p.gender === 'Male' ? t('Son of', 'ପୁତ୍ର') : p.gender === 'Female' ? t('Daughter of', 'କନ୍ୟା') : t('Child of', 'ସନ୍ତାନ')}: <span className="font-medium text-gray-800">{p.guardian}</span>
                    </p>
                    <div className="text-xs text-gray-600 flex items-center gap-1.5 mt-1 flex-wrap">
                      <span>{t(p.gender, p.gender === 'Male' ? 'ପୁରୁଷ' : p.gender === 'Female' ? 'ମହିଳା' : '')}</span>
                      {p.age > 0 && <><span className="text-gray-300">.</span><span>{p.age}{t('y', 'ବ')}</span></>}
                      {p.religion && <><span className="text-gray-300">.</span><span>{RELIGION_OPTIONS.find(o => o.value === p.religion) ? t(RELIGION_OPTIONS.find(o => o.value === p.religion).en, RELIGION_OPTIONS.find(o => o.value === p.religion).od) : p.religion}</span></>}
                      {p.education && p.education !== 'None' && <><span className="text-gray-300">.</span><span>{t(p.education, p.education === 'Graduate' ? 'ସ୍ନାତକ' : p.education)}</span></>}
                    </div>
                    {(p.mobile || displaySerial || p.aadhaar || displayEpic) && (
                      <p className="text-[10px] font-mono text-gray-700 mt-0.5 truncate">
                        {p.mobile ? `${t('Mobile', 'ମୋବାଇଲ')}: ${p.mobile}` : ''}
                        {p.mobile && (displaySerial || p.aadhaar || displayEpic) ? ' · ' : ''}
                        {displaySerial ? `${t('Booth Sl', 'ବୁଥ୍ କ୍ର.')}: ${displaySerial}` : ''}
                        {displaySerial && (p.aadhaar || displayEpic) ? ' · ' : ''}
                        {p.aadhaar ? `${t('Aadhaar', 'ଆଧାର')}: ${formatAadhaar(p.aadhaar)}` : ''}
                        {p.aadhaar && displayEpic ? ' · ' : ''}
                        {displayEpic ? `${t('EPIC', 'EPIC')}: ${displayEpic}` : ''}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 inline-flex items-center px-2.5 py-1 rounded-lg border border-emerald-200/80 bg-white/85 text-emerald-800 text-[11px] font-bold shadow-sm">
                    {t('View', 'ଦେଖନ୍ତୁ')}
                  </span>
                </div>
              </Link>
              )
            })}
          </div>
        )}
      </main>

      <BottomNav lang={lang} t={t} />
    </div>
  )
}
