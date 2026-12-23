import Link from 'next/link'
import { useState, useEffect } from 'react'
import AdminPageShell from '../../components/admin/AdminPageShell'
import { getFamilyCardTheme } from '../../components/cardStyles'
import { fetchAllLeaders, getCachedLeadersSync } from '../../lib/leaders'
import { getInitials } from '../../lib/adminCatalog'

function LeadersAdminView({ t }) {
  const [leaders, setLeaders] = useState(null)

  useEffect(() => {
    let active = true
    const cached = getCachedLeadersSync()
    if (cached) setLeaders(cached)
    fetchAllLeaders()
      .then(data => { if (active) setLeaders(data) })
      .catch(() => { if (active) setLeaders(prev => prev || []) })
    return () => { active = false }
  }, [])

  const cardTheme = getFamilyCardTheme()

  return (
    <div className="space-y-4">
      <div className="bg-emerald-800 text-white rounded-2xl p-4 shadow-md">
        <p className="text-green-200 text-[10px] font-bold uppercase tracking-widest">
          {t('Admin · Village Leaders', 'ଆଡମିନ୍ · ଗାଁ ନେତା')}
        </p>
        <p className="text-xl font-bold mt-0.5">
          {leaders === null ? '…' : leaders.length} {t('Village Leaders', 'ଗାଁ ନେତା')}
        </p>
      </div>

      {leaders === null ? (
        <p className="text-center text-xs text-gray-400 py-8">{t('Loading leaders...', 'ନେତା ତଥ୍ୟ ଲୋଡ୍ ହେଉଛି...')}</p>
      ) : leaders.length === 0 ? (
        <p className="text-center text-xs text-gray-400 py-8">{t('No leaders found.', 'କୌଣସି ନେତା ମିଳିଲେ ନାହିଁ।')}</p>
      ) : (
        <div className="space-y-3">
          {leaders.map((leader) => {
            return (
              <Link
                key={leader.id}
                href={`/admin/leaders/${leader.id}`}
                className={`${cardTheme.card} rounded-2xl border shadow-sm p-3.5 transition-all flex items-center gap-3`}
              >
                <span className={`w-12 h-12 rounded-full bg-gradient-to-r ${cardTheme.avatar} text-white text-sm font-bold flex items-center justify-center shrink-0 shadow-sm ring-2 ${cardTheme.ring}`}>
                  {leader.initials || getInitials(leader.name)}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-gray-800 truncate">{leader.name}</p>
                  <div className="flex items-center gap-2 flex-wrap mt-1">
                    <span className={`text-[10px] font-semibold ${cardTheme.badge} rounded-full px-2.5 py-0.5`}>
                      {leader.role}
                    </span>
                    {leader.phone && (
                      <span className="text-[11px] text-gray-600 font-mono">{leader.phone}</span>
                    )}
                  </div>
                </div>
                <span className="shrink-0 w-8 h-8 rounded-lg border border-gray-200 bg-white/85 text-gray-500 flex items-center justify-center">
                  <span className="material-icons-outlined text-base">chevron_right</span>
                </span>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function AdminLeadersPage() {
  return (
    <AdminPageShell
      titleEn="Village Leaders"
      titleOd="ଗାଁ ନେତୃତ୍ୱ"
      renderHeaderAction={(t) => (
        <Link
          href="/add-leader?admin=1&from=admin-leaders"
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-emerald-800 text-xs font-bold hover:bg-emerald-50 transition-colors shadow-sm shrink-0"
        >
          <span className="material-icons-outlined text-base">add</span>
          {t('Add', 'ଯୋଡନ୍ତୁ')}
        </Link>
      )}
    >
      {({ t }) => <LeadersAdminView t={t} />}
    </AdminPageShell>
  )
}
