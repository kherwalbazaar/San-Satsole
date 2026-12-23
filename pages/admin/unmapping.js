import Link from 'next/link'
import { useState, useEffect, useMemo } from 'react'
import AdminPageShell from '../../components/admin/AdminPageShell'
import { getMemberCardTheme } from '../../components/cardStyles'
import MemberAvatar from '../../components/MemberAvatar'
import { fetchAllFamilies, getCachedFamiliesSync } from '../../lib/families'
import { getInitials } from '../../lib/adminCatalog'
import { toOdiaName } from '../../lib/odiaTranslit'

function UnmappingView({ t }) {
  const [families, setFamilies] = useState(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    let active = true
    const cached = getCachedFamiliesSync()
    if (Array.isArray(cached)) setFamilies(cached)
    fetchAllFamilies()
      .then(data => { if (active) setFamilies(data) })
      .catch(() => { if (active) setFamilies(prev => prev || []) })
    return () => { active = false }
  }, [])

  const unmappedMembers = useMemo(() => {
    const list = []
    for (const f of families || []) {
      const familyHasHead = f.hasHead !== false && (f.familyMembers || []).some(mem => mem.role === 'Head')
      ;(f.familyMembers || []).forEach((m, idx) => {
        if (m.unmapped === true || !familyHasHead) {
          const odiaName = (m.nameOd || '').trim() || toOdiaName(m.name || '')
          list.push({
            ...m,
            odiaName,
            memberIndex: idx,
            familyDocId: f.id,
          })
        }
      })
    }
    return list.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
  }, [families])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return unmappedMembers
    return unmappedMembers.filter(m =>
      String(m.name || '').toLowerCase().includes(q) ||
      String(m.odiaName || '').toLowerCase().includes(q)
    )
  }, [unmappedMembers, search])

  return (
    <div className="space-y-4">
      <div className="bg-emerald-800 text-white rounded-2xl p-4 shadow-md">
        <p className="text-green-200 text-[10px] font-bold uppercase tracking-widest">
          {t('Admin · Unmapping', 'ଆଡମିନ୍ · ଅନମ୍ୟାପିଂ')}
        </p>
        <p className="text-xl font-bold mt-0.5">
          {families === null ? '…' : unmappedMembers.length} {t('Unmapped Members', 'ଅନମ୍ୟାପ୍ ସଦସ୍ୟ')}
        </p>
        <p className="text-[11px] text-emerald-100/90 mt-1">
          {t(
            'Tap any member to fill full details, map to a family head, or set as head.',
            'ସମ୍ପୂର୍ଣ୍ଣ ତଥ୍ୟ ପୂରଣ କରିବାକୁ, ମୁଖିଆଙ୍କ ସହ ଯୋଡିବାକୁ କିମ୍ବା ମୁଖିଆ କରିବାକୁ ସଦସ୍ୟଙ୍କ ଉପରେ ଟାପ୍ କରନ୍ତୁ।'
          )}
        </p>
      </div>

      <div className="relative">
        <span className="material-icons-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg">search</span>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          aria-label={t('Search unmapped members', 'ଅନମ୍ୟାପ୍ ସଦସ୍ୟ ଖୋଜନ୍ତୁ')}
          placeholder={t('Search name in English or Odia...', 'ଇଂରାଜୀ କିମ୍ବା ଓଡ଼ିଆରେ ନାମ ଖୋଜନ୍ତୁ...')}
          className="w-full pl-9 pr-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
        />
      </div>

      {families === null ? (
        <p className="text-center text-xs text-gray-400 py-8">{t('Loading members...', 'ସଦସ୍ୟ ଲୋଡ୍ ହେଉଛି...')}</p>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 text-center space-y-1.5">
          <span className="material-icons-outlined text-3xl text-emerald-600">check_circle</span>
          <p className="text-sm font-bold text-gray-700">{t('No unmapped members', 'କୌଣସି ଅନମ୍ୟାପ୍ ସଦସ୍ୟ ନାହାନ୍ତି')}</p>
          <p className="text-xs text-gray-400">
            {t('All imported members have been mapped and updated.', 'ସମସ୍ତ ଆମଦାନୀ ସଦସ୍ୟ ମ୍ୟାପ୍ ଓ ଅପଡେଟ୍ ହୋଇସାରିଛନ୍ତି।')}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((m, idx) => {
            const theme = getMemberCardTheme()
            return (
              <Link
                key={`${m.familyDocId}-${m.memberIndex}-${idx}`}
                href={`/family/${m.familyDocId}/member/${m.memberIndex}?from=unmapping`}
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
                  <p className="text-sm font-bold text-gray-800 truncate">{m.name}</p>
                  <p className="text-xs font-medium text-gray-600 truncate mt-0.5">{m.odiaName}</p>
                </div>
                <span className="shrink-0 inline-flex items-center px-2.5 py-1 rounded-lg border border-emerald-200/80 bg-white/85 text-emerald-800 text-[11px] font-bold shadow-sm">
                  {t('View', 'ଦେଖନ୍ତୁ')}
                </span>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function AdminUnmappingPage() {
  return (
    <AdminPageShell
      titleEn="Unmapping"
      titleOd="ଅନମ୍ୟାପିଂ"
    >
      {({ t }) => <UnmappingView t={t} />}
    </AdminPageShell>
  )
}
