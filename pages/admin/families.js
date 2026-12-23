import Link from 'next/link'
import { useState, useEffect, useMemo } from 'react'
import AdminPageShell from '../../components/admin/AdminPageShell'
import { getFamilyCardTheme } from '../../components/cardStyles'
import { fetchAllFamilies, getCachedFamiliesSync } from '../../lib/families'
import {
  memberCountOf,
  getInitials,
  getFamilyCategory,
  translateCategory,
} from '../../lib/adminCatalog'

function FamiliesAdminView({ t }) {
  const [families, setFamilies] = useState(null)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')

  useEffect(() => {
    let active = true
    const cached = getCachedFamiliesSync()
    if (Array.isArray(cached)) setFamilies(cached)
    fetchAllFamilies()
      .then(data => { if (active) setFamilies(data) })
      .catch(() => { if (active) setFamilies(prev => prev || []) })
    return () => { active = false }
  }, [])

  const categories = useMemo(() => {
    const set = new Set()
    for (const f of families || []) set.add(getFamilyCategory(f))
    return Array.from(set)
  }, [families])

  const groupedFamilies = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = (families || []).filter(f => {
      if (categoryFilter !== 'all' && getFamilyCategory(f) !== categoryFilter) return false
      if (!q) return true
      return [f.headName, f.familyId, f.houseNo, f.serialNo, f.religion, f.mobile, ...(f.tags || [])]
        .filter(Boolean)
        .some(v => String(v).toLowerCase().includes(q))
    })

    const groups = new Map()
    for (const f of filtered) {
      const cat = getFamilyCategory(f)
      if (!groups.has(cat)) groups.set(cat, [])
      groups.get(cat).push(f)
    }
    return Array.from(groups.entries()).map(([category, items]) => ({ category, items }))
  }, [families, search, categoryFilter])

  return (
    <div className="space-y-4">
      <div className="bg-emerald-800 text-white rounded-2xl p-4 shadow-md">
        <p className="text-green-200 text-[10px] font-bold uppercase tracking-widest">
          {t('Admin · Families', 'ଆଡମିନ୍ · ପରିବାର')}
        </p>
        <p className="text-xl font-bold mt-0.5">
          {families === null ? '…' : families.length} {t('Families', 'ପରିବାର')}
        </p>
      </div>

      <div className="relative">
        <span className="material-icons-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg">search</span>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          aria-label={t('Search families', 'ପରିବାର ଖୋଜନ୍ତୁ')}
          placeholder={t('Search head name, family ID or mobile...', 'ମୁଖିଆ ନାମ, ପରିବାର ID କିମ୍ବା ମୋବାଇଲ୍ ଖୋଜନ୍ତୁ...')}
          className="w-full pl-9 pr-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
        />
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-semibold transition-colors ${
            categoryFilter === 'all' ? 'bg-emerald-700 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          {t('All', 'ସମସ୍ତ')} ({(families || []).length})
        </button>
        {categories.map(cat => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-semibold transition-colors ${
              categoryFilter === cat ? 'bg-emerald-700 text-white' : 'bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50'
            }`}
          >
            {translateCategory(cat, t)}
          </button>
        ))}
      </div>

      {families === null ? (
        <p className="text-center text-xs text-gray-400 py-8">{t('Loading families...', 'ପରିବାର ଲୋଡ୍ ହେଉଛି...')}</p>
      ) : groupedFamilies.length === 0 ? (
        <p className="text-center text-xs text-gray-400 py-8">{t('No families found.', 'କୌଣସି ପରିବାର ମିଳିଲା ନାହିଁ।')}</p>
      ) : (
        <div className="space-y-4">
          {groupedFamilies.map(section => (
            <section key={section.category} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                  {translateCategory(section.category, t)}
                </span>
                <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                  {section.items.length}
                </span>
              </div>

              {section.items.map(family => {
                const theme = getFamilyCardTheme()
                return (
                <Link
                  key={family.id}
                  href={`/family/${family.id}?from=families`}
                  className={`${theme.card} rounded-2xl border shadow-sm p-3.5 transition-all flex items-center gap-3`}
                >
                  <span className={`w-10 h-10 rounded-full bg-gradient-to-r ${theme.avatar} text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-sm`}>
                    {getInitials(family.headName)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-bold text-gray-800 truncate">{family.headName}</span>
                      {!(family.familyMembers || []).some(m => m.role === 'Head') && (
                        <span className="text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded">
                          {t('No Head', 'ମୁଖିଆ ନାହାନ୍ତି')}
                        </span>
                      )}
                      <span className={`text-[10px] font-semibold ${theme.badge} px-1.5 py-0.5 rounded`}>
                        {translateCategory(getFamilyCategory(family), t)}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-600 font-mono truncate mt-0.5">
                      {family.mobile ? `${family.mobile} · ` : ''}{family.houseNo ? `${t('House', 'ଘର')} ${family.houseNo} · ` : ''}{family.serialNo ? `${t('Booth Sl', 'ବୁଥ୍ କ୍ର.')} ${family.serialNo} · ` : ''}{family.religion ? `${family.religion} · ` : ''}{memberCountOf(family)} {t('members', 'ସଦସ୍ୟ')}
                    </p>
                  </div>
                  <span className="shrink-0 w-8 h-8 rounded-lg border border-gray-200 bg-white/85 text-gray-500 flex items-center justify-center">
                    <span className="material-icons-outlined text-base">chevron_right</span>
                  </span>
                </Link>
                )
              })}
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

export default function AdminFamiliesPage() {
  return (
    <AdminPageShell
      titleEn="Family List"
      titleOd="ପରିବାର ତାଲିକା"
      renderHeaderAction={(t) => (
        <Link
          href="/add-family?admin=1&from=admin-families"
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-emerald-800 text-xs font-bold hover:bg-emerald-50 transition-colors shadow-sm shrink-0"
        >
          <span className="material-icons-outlined text-base">add</span>
          {t('Add', 'ଯୋଡନ୍ତୁ')}
        </Link>
      )}
    >
      {({ t }) => <FamiliesAdminView t={t} />}
    </AdminPageShell>
  )
}
