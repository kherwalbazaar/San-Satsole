import Link from 'next/link'
import { useState, useEffect, useMemo } from 'react'
import AdminPageShell from '../../components/admin/AdminPageShell'
import { getMemberCardTheme } from '../../components/cardStyles'
import MemberAvatar from '../../components/MemberAvatar'
import { fetchAllFamilies, getCachedFamiliesSync } from '../../lib/families'
import {
  getInitials,
  getFamilyCategory,
  getMemberCategory,
  translateCategory,
  formatAadhaar,
  isMinorMember,
  MEMBER_CATEGORY_RULES,
} from '../../lib/adminCatalog'

function MembersAdminView({ t }) {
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

  const allMembers = useMemo(() => {
    const list = []
    for (const f of families || []) {
      ;(f.familyMembers || []).forEach((m, idx) => {
        list.push({
          ...m,
          mobile: m.mobile || (m.role === 'Head' ? f.mobile : ''),
          religion: m.religion || f.religion || '',
          memberIndex: idx,
          familyDocId: f.id,
          familyCode: f.familyId,
          guardian: f.headName,
          familyCategory: getFamilyCategory(f),
          memberCategory: getMemberCategory(m),
        })
      })
    }
    return list.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
  }, [families])

  const categories = useMemo(() => {
    const order = [...MEMBER_CATEGORY_RULES.map(r => r.id), 'Family Heads', 'Others']
    const present = new Set(allMembers.map(m => m.memberCategory))
    return order.filter(c => present.has(c))
  }, [allMembers])

  const groupedMembers = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = allMembers.filter(m => {
      if (categoryFilter !== 'all' && m.memberCategory !== categoryFilter) return false
      if (!q) return true
      return [m.name, m.guardian, m.familyCode, m.occupation, m.education, m.role, m.relation, m.religion, m.mobile, m.serialNo, m.aadhaar, m.epicNo]
        .filter(Boolean)
        .some(v => String(v).toLowerCase().includes(q))
    })

    const groups = new Map()
    for (const m of filtered) {
      if (!groups.has(m.memberCategory)) groups.set(m.memberCategory, [])
      groups.get(m.memberCategory).push(m)
    }
    return Array.from(groups.entries()).map(([category, items]) => ({ category, items }))
  }, [allMembers, search, categoryFilter])

  return (
    <div className="space-y-4">
      <div className="bg-emerald-800 text-white rounded-2xl p-4 shadow-md flex items-center justify-between gap-3">
        <div>
          <p className="text-green-200 text-[10px] font-bold uppercase tracking-widest">
            {t('Admin · Members', 'ଆଡମିନ୍ · ସଦସ୍ୟ')}
          </p>
          <p className="text-xl font-bold mt-0.5">
            {families === null ? '…' : allMembers.length} {t('Members', 'ସଦସ୍ୟ')}
          </p>
        </div>
        <Link
          href="/admin/excel"
          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold text-white transition-colors"
        >
          <span className="material-icons-outlined text-base">table_view</span>
          {t('Excel', 'Excel')}
        </Link>
      </div>

      <div className="relative">
        <span className="material-icons-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg">search</span>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          aria-label={t('Search members', 'ସଦସ୍ୟ ଖୋଜନ୍ତୁ')}
          placeholder={t('Search member name, family or occupation...', 'ସଦସ୍ୟ ନାମ, ପରିବାର କିମ୍ବା ବୃତ୍ତି ଖୋଜନ୍ତୁ...')}
          className="w-full pl-9 pr-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
        />
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-semibold transition-colors ${
            categoryFilter === 'all' ? 'bg-sky-700 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          {t('All', 'ସମସ୍ତ')} ({allMembers.length})
        </button>
        {categories.map(cat => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-semibold transition-colors ${
              categoryFilter === cat ? 'bg-sky-700 text-white' : 'bg-white border border-sky-200 text-sky-700 hover:bg-sky-50'
            }`}
          >
            {translateCategory(cat, t)}
          </button>
        ))}
      </div>

      {families === null ? (
        <p className="text-center text-xs text-gray-400 py-8">{t('Loading members...', 'ସଦସ୍ୟ ଲୋଡ୍ ହେଉଛି...')}</p>
      ) : groupedMembers.length === 0 ? (
        <p className="text-center text-xs text-gray-400 py-8">{t('No members found.', 'କୌଣସି ସଦସ୍ୟ ମିଳିଲା ନାହିଁ।')}</p>
      ) : (
        <div className="space-y-4">
          {groupedMembers.map(section => (
            <section key={section.category} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-800">
                  {translateCategory(section.category, t)}
                </span>
                <span className="text-[10px] font-bold bg-sky-100 text-sky-700 px-2 py-0.5 rounded-full">
                  {section.items.length}
                </span>
              </div>

              {section.items.map((m, idx) => {
                const theme = getMemberCardTheme()
                const minor = isMinorMember(m)
                const displaySerial = minor ? t('Minor', 'ନାବାଳକ') : m.serialNo
                const displayEpic = minor ? t('Minor', 'ନାବାଳକ') : m.epicNo
                return (
                <Link
                  key={`${m.familyDocId}-${m.name}-${idx}`}
                  href={`/family/${m.familyDocId}/member/${m.memberIndex}?from=members`}
                  className={`${theme.card} rounded-2xl border shadow-sm p-3.5 transition-all flex items-center gap-3`}
                >
                  <MemberAvatar
                    photoUrl={m.photoUrl}
                    name={m.name}
                    initials={m.initials || getInitials(m.name)}
                    gradientClass={theme.avatar}
                    ringClass={theme.ring}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-bold text-gray-800 truncate">{m.name}</span>
                      {m.role === 'Head' && (
                        <span className="text-[10px] font-semibold bg-emerald-100/90 text-emerald-800 px-1.5 py-0.5 rounded">
                          {t('Head', 'ମୁଖିଆ')}
                        </span>
                      )}
                      {m.age > 0 && (
                        <span className="text-[10px] font-semibold bg-white/80 text-gray-700 border border-gray-200/70 px-1.5 py-0.5 rounded">
                          {m.age}{t('y', 'ବ')}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-600 truncate mt-0.5">
                      {t('Family', 'ପରିବାର')}: <span className="font-medium text-gray-700">{m.guardian}</span>
                      {m.religion ? ` · ${m.religion}` : ''}
                      {m.occupation && m.occupation !== 'None' ? ` · ${m.occupation}` : ''}
                      {m.education && m.education !== 'None' ? ` · ${m.education}` : ''}
                    </p>
                    {(m.mobile || displaySerial || m.aadhaar || displayEpic) && (
                      <p className="text-[10px] font-mono text-gray-700 mt-0.5 truncate">
                        {m.mobile ? `${t('Mobile', 'ମୋବାଇଲ')}: ${m.mobile}` : ''}
                        {m.mobile && (displaySerial || m.aadhaar || displayEpic) ? ' · ' : ''}
                        {displaySerial ? `${t('Booth Sl', 'ବୁଥ୍ କ୍ର.')}: ${displaySerial}` : ''}
                        {displaySerial && (m.aadhaar || displayEpic) ? ' · ' : ''}
                        {m.aadhaar ? `${t('Aadhaar', 'ଆଧାର')}: ${formatAadhaar(m.aadhaar)}` : ''}
                        {m.aadhaar && displayEpic ? ' · ' : ''}
                        {displayEpic ? `${t('EPIC', 'EPIC')}: ${displayEpic}` : ''}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 inline-flex items-center px-2.5 py-1 rounded-lg border border-emerald-200/80 bg-white/85 text-emerald-800 text-[11px] font-bold shadow-sm">
                    {t('View', 'ଦେଖନ୍ତୁ')}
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

export default function AdminMembersPage() {
  return (
    <AdminPageShell
      titleEn="Member List"
      titleOd="ସଦସ୍ୟ ତାଲିକା"
      renderHeaderAction={(t) => (
        <Link
          href="/add-member?admin=1&from=admin-members"
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-emerald-800 text-xs font-bold hover:bg-emerald-50 transition-colors shadow-sm shrink-0"
        >
          <span className="material-icons-outlined text-base">add</span>
          {t('Add', 'ଯୋଡନ୍ତୁ')}
        </Link>
      )}
    >
      {({ t }) => <MembersAdminView t={t} />}
    </AdminPageShell>
  )
}
