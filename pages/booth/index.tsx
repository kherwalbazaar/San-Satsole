import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import type { AgeGroup, Gender, Voter, VoterInput } from '../../types/voter'
import {
  AGE_GROUP_OPTIONS,
  formatDisplayDate,
  getAgeGroup,
  getAgeGroupBadgeClass,
  getAgeGroupLabel,
  getVoterAge,
  matchesAgeGroup,
  parseAsOfDate,
  summarizeVoters,
  toDateInputValue,
} from '../../lib/booth/voterAge'
import {
  archiveVoter,
  bulkImportVoters,
  listVoters,
  saveVoter,
  seedSampleVoters,
  BOOTH_PROJECT_ID,
  SAMPLE_VOTER_COUNT,
} from '../../lib/booth/votersRepo'
import { csvToVoterInputs, sampleCsvTemplate, votersToCsv } from '../../lib/booth/csv'
import VoterForm from '../../components/booth/VoterForm'

const PAGE_SIZE = 20

type ModalState = { mode: 'add' } | { mode: 'edit'; voter: Voter }

interface ImportState {
  fileName: string
  voters: VoterInput[]
  errors: string[]
}

interface ToastState {
  kind: 'success' | 'error'
  text: string
}

const selectCls =
  'w-full mt-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent'
const filterLabelCls = 'text-[10px] font-bold text-gray-400 uppercase tracking-widest'

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase()
}

function downloadBlob(content: string, fileName: string, mime: string) {
  const blob = new Blob(['\uFEFF' + content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export default function BoothDashboard() {
  const router = useRouter()
  const [voters, setVoters] = useState<Voter[] | null>(null)
  const [loadError, setLoadError] = useState('')
  const [reloading, setReloading] = useState(false)

  const todayStr = toDateInputValue(new Date())
  const [asOfStr, setAsOfStr] = useState(todayStr)
  const asOfDate = useMemo(() => parseAsOfDate(asOfStr), [asOfStr])

  const [search, setSearch] = useState('')
  const [boothFilter, setBoothFilter] = useState('all')
  const [genderFilter, setGenderFilter] = useState<'all' | Gender>('all')
  const [ageGroupFilter, setAgeGroupFilter] = useState<AgeGroup>('all')
  const [page, setPage] = useState(1)

  const [modal, setModal] = useState<ModalState | null>(null)
  const [importState, setImportState] = useState<ImportState | null>(null)
  const [importing, setImporting] = useState(false)
  const [seeding, setSeeding] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const refresh = useCallback(async () => {
    setReloading(true)
    try {
      const data = await listVoters()
      setVoters(data)
      setLoadError('')
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load voters.')
      setVoters(prev => prev ?? [])
    } finally {
      setReloading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4500)
    return () => clearTimeout(timer)
  }, [toast])

  // Lock body scroll while a modal is open
  useEffect(() => {
    if (!modal && !importState) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [modal, importState])

  // Escape closes modals
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (modal) setModal(null)
      else if (importState && !importing) setImportState(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modal, importState, importing])

  const activeVoters = useMemo(() => (voters ?? []).filter(v => v.is_active), [voters])

  const ageById = useMemo(() => {
    const map = new Map<string, number | null>()
    for (const v of activeVoters) map.set(v.id, getVoterAge(v, asOfDate))
    return map
  }, [activeVoters, asOfDate])

  const boothOptions = useMemo(
    () => Array.from(new Set(activeVoters.map(v => v.booth_no))).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    [activeVoters]
  )

  // Summary cards follow the booth selection and the "age as of" date.
  const summary = useMemo(
    () => summarizeVoters(activeVoters.filter(v => boothFilter === 'all' || v.booth_no === boothFilter), asOfDate),
    [activeVoters, boothFilter, asOfDate]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return activeVoters.filter(v => {
      if (boothFilter !== 'all' && v.booth_no !== boothFilter) return false
      if (genderFilter !== 'all' && v.gender !== genderFilter) return false
      if (!matchesAgeGroup(ageById.get(v.id) ?? null, ageGroupFilter)) return false
      if (q) {
        const haystack = [v.full_name, v.epic_no, v.mobile_no, v.house_no]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }, [activeVoters, boothFilter, genderFilter, ageGroupFilter, ageById, search])

  // Reset pagination whenever filters change
  useEffect(() => {
    setPage(1)
  }, [search, boothFilter, genderFilter, ageGroupFilter, asOfStr])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paged = useMemo(
    () => filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filtered, currentPage]
  )

  const hasActiveFilters =
    search.trim() !== '' || boothFilter !== 'all' || genderFilter !== 'all' || ageGroupFilter !== 'all'

  const resetFilters = () => {
    setSearch('')
    setBoothFilter('all')
    setGenderFilter('all')
    setAgeGroupFilter('all')
  }

  /* ------------------------------ Handlers ------------------------------ */

  const handleSave = async (input: VoterInput) => {
    const editing = Boolean(input.id)
    await saveVoter(input)
    await refresh()
    setModal(null)
    setToast({ kind: 'success', text: editing ? 'Voter updated successfully.' : 'Voter added successfully.' })
  }

  const handleArchive = async (voter: Voter) => {
    const ok = window.confirm(
      `Archive ${voter.full_name}? They will be removed from active rolls. The Firestore record is kept (is_active = false) and can be restored from the Firebase Console.`
    )
    if (!ok) return
    try {
      await archiveVoter(voter.id)
      await refresh()
      setToast({ kind: 'success', text: `${voter.full_name} archived.` })
    } catch (err) {
      setToast({ kind: 'error', text: err instanceof Error ? err.message : 'Could not archive voter.' })
    }
  }

  const handleExport = () => {
    if (filtered.length === 0) return
    const csv = votersToCsv(filtered, asOfDate)
    const boothPart = boothFilter === 'all' ? 'all-booths' : `booth-${boothFilter}`
    downloadBlob(csv, `voters-${boothPart}-as-of-${asOfStr}.csv`, 'text/csv;charset=utf-8;')
    setToast({ kind: 'success', text: `Exported ${filtered.length} voter${filtered.length === 1 ? '' : 's'} to CSV.` })
  }

  const handleDownloadTemplate = () => {
    downloadBlob(sampleCsvTemplate(), 'voters-import-template.csv', 'text/csv;charset=utf-8;')
  }

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const { voters: parsed, errors } = csvToVoterInputs(text)
      setImportState({ fileName: file.name, voters: parsed, errors })
    } catch {
      setToast({ kind: 'error', text: 'Could not read the selected CSV file.' })
    }
  }

  const handleSeedSample = async () => {
    const ok = window.confirm(
      `Load ${SAMPLE_VOTER_COUNT} sample voters into Firebase project "${BOOTH_PROJECT_ID}"? This only works while the voters collection is empty, and sample rows can be deleted from the Firebase Console later.`
    )
    if (!ok) return
    setSeeding(true)
    try {
      const count = await seedSampleVoters()
      await refresh()
      setToast({ kind: 'success', text: `Loaded ${count} sample voters into Firestore.` })
    } catch (err) {
      setToast({ kind: 'error', text: err instanceof Error ? err.message : 'Could not load sample voters.' })
    } finally {
      setSeeding(false)
    }
  }

  const handleConfirmImport = async () => {
    if (!importState || importState.voters.length === 0) return
    setImporting(true)
    try {
      const result = await bulkImportVoters(importState.voters)
      await refresh()
      setImportState(null)
      setToast({
        kind: 'success',
        text: `Import complete: ${result.added} added, ${result.updated} updated.`,
      })
    } catch (err) {
      setToast({ kind: 'error', text: err instanceof Error ? err.message : 'Import failed.' })
    } finally {
      setImporting(false)
    }
  }

  const scopeLabel = boothFilter === 'all' ? 'All booths' : `Booth ${boothFilter}`

  const summaryCards = [
    { label: 'Total Voters', value: summary.total, icon: 'groups', tone: 'bg-emerald-50 text-emerald-700', hint: scopeLabel },
    { label: 'Male', value: summary.male, icon: 'man', tone: 'bg-sky-50 text-sky-700', hint: 'Active voters' },
    {
      label: 'Female',
      value: summary.female,
      icon: 'woman',
      tone: 'bg-pink-50 text-pink-700',
      hint: summary.other > 0 ? `+ ${summary.other} Other` : 'Active voters',
    },
    { label: '18–25 First-Time', value: summary.firstTime, icon: 'how_to_reg', tone: 'bg-cyan-50 text-cyan-700', hint: `As of ${formatDisplayDate(asOfDate)}` },
    { label: 'Senior Citizens (60+)', value: summary.senior60, icon: 'elderly', tone: 'bg-violet-50 text-violet-700', hint: `As of ${formatDisplayDate(asOfDate)}` },
    { label: '80+ Voters', value: summary.elderly80, icon: 'health_and_safety', tone: 'bg-rose-50 text-rose-700', hint: `As of ${formatDisplayDate(asOfDate)}` },
  ]

  return (
    <div className="min-h-screen bg-slate-50 text-gray-800">
      <Head>
        <title>Election Booth Dashboard — San Satsole</title>
        <meta name="description" content="Election booth voter data management with dynamic age calculation, filters, CSV import and export." />
      </Head>

      {/* Top bar */}
      <header className="bg-emerald-800 text-white border-b border-emerald-700/60 sticky top-0 z-30 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link href={router.query.admin === '1' ? '/admin' : '/'} aria-label={router.query.admin === '1' ? 'Back to admin' : 'Back to home'} className="text-emerald-100 hover:text-white transition-colors shrink-0">
              <span className="material-icons-outlined text-2xl">arrow_back</span>
            </Link>
            <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white items-center justify-center hidden sm:flex shrink-0">
              <span className="material-icons-outlined text-xl">how_to_vote</span>
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-white leading-tight truncate">Election Booth</h1>
              <p className="text-[11px] text-emerald-200 font-medium hidden xs:block">Booth Data Management</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setModal({ mode: 'add' })}
            className="shrink-0 inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 bg-white text-emerald-800 text-sm font-semibold rounded-xl hover:bg-emerald-50 transition-colors shadow-sm"
          >
            <span className="material-icons-outlined text-lg">person_add</span>
            <span className="hidden sm:inline">Add Voter</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-5 space-y-5 pb-20">
        {loadError && (
          <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-2xl px-4 py-3 text-sm flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <span className="material-icons-outlined text-lg">error</span>
              {loadError}
            </span>
            <button type="button" onClick={() => refresh()} className="text-xs font-semibold underline shrink-0">Retry</button>
          </div>
        )}

        {/* Hero + as-of date */}
        <section className="bg-emerald-800 text-white rounded-3xl p-5 sm:p-6 shadow-lg">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
            <div>
              <p className="text-green-200 text-[11px] font-bold uppercase tracking-widest">Booth Dashboard</p>
              <h2 className="text-2xl sm:text-3xl font-bold mt-1">Voter Roll &amp; Age Analysis</h2>
              <p className="text-green-100/90 text-sm mt-2 max-w-2xl leading-relaxed">
                Ages are calculated live from date of birth — no static age is ever stored. Pick any date to see who
                turns 18+ or 80+ on an upcoming election or qualifying day.
              </p>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-2xl p-4 backdrop-blur-sm w-full lg:w-auto shrink-0">
              <label htmlFor="as-of-date" className="text-[10px] font-bold uppercase tracking-widest text-green-100 flex items-center gap-1.5">
                <span className="material-icons-outlined text-sm">event</span>
                Age as of date
              </label>
              <div className="flex items-center gap-2 mt-2">
                <input
                  id="as-of-date"
                  type="date"
                  value={asOfStr}
                  onChange={e => setAsOfStr(e.target.value || todayStr)}
                  className="bg-white text-gray-800 text-sm font-semibold rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-300 w-full"
                />
                {asOfStr !== todayStr && (
                  <button
                    type="button"
                    onClick={() => setAsOfStr(todayStr)}
                    className="shrink-0 text-[11px] font-semibold bg-white/15 hover:bg-white/25 rounded-lg px-2.5 py-2 transition-colors"
                  >
                    Today
                  </button>
                )}
              </div>
              <p className="text-[11px] text-green-100/80 mt-1.5">
                Showing ages as on <span className="font-semibold text-white">{formatDisplayDate(asOfDate)}</span>
              </p>
            </div>
          </div>
        </section>

        {/* Summary cards */}
        <section aria-label="Voter summary" className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {summaryCards.map(card => (
            <div key={card.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${card.tone}`}>
                <span className="material-icons-outlined text-lg">{card.icon}</span>
              </div>
              <p className="text-2xl font-bold text-gray-800 mt-2.5 leading-none tabular-nums">
                {voters === null ? '…' : card.value.toLocaleString('en-US')}
              </p>
              <p className="text-[11px] font-semibold text-gray-600 mt-1.5 leading-snug">{card.label}</p>
              <p className="text-[10px] text-gray-400 mt-0.5 truncate">{card.hint}</p>
            </div>
          ))}
        </section>

        {/* Search, filters and actions */}
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
            <div className="sm:col-span-2 lg:col-span-4">
              <label htmlFor="voter-search" className={filterLabelCls}>Search</label>
              <div className="relative mt-1">
                <span className="material-icons-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg">search</span>
                <input
                  id="voter-search"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-9 pr-9 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  placeholder="Name, EPIC No, mobile or house no..."
                />
                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <span className="material-icons-outlined text-lg">close</span>
                  </button>
                )}
              </div>
            </div>
            <div className="lg:col-span-2">
              <label htmlFor="filter-booth" className={filterLabelCls}>Booth No.</label>
              <select id="filter-booth" value={boothFilter} onChange={e => setBoothFilter(e.target.value)} className={selectCls}>
                <option value="all">All Booths</option>
                {boothOptions.map(b => (
                  <option key={b} value={b}>Booth {b}</option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-2">
              <label htmlFor="filter-gender" className={filterLabelCls}>Gender</label>
              <select id="filter-gender" value={genderFilter} onChange={e => setGenderFilter(e.target.value as 'all' | Gender)} className={selectCls}>
                <option value="all">All Genders</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="lg:col-span-2">
              <label htmlFor="filter-age-group" className={filterLabelCls}>Age Group</label>
              <select id="filter-age-group" value={ageGroupFilter} onChange={e => setAgeGroupFilter(e.target.value as AgeGroup)} className={selectCls}>
                {AGE_GROUP_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-2 flex items-end">
              <button
                type="button"
                onClick={resetFilters}
                disabled={!hasActiveFilters}
                className="w-full py-2.5 px-3 border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
              >
                <span className="material-icons-outlined text-base">restart_alt</span>
                Reset
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-gray-100">
            <p className="text-xs text-gray-500">
              Showing <span className="font-bold text-gray-800">{filtered.length}</span> of{' '}
              <span className="font-bold text-gray-800">{activeVoters.length}</span> active voters
              {boothFilter !== 'all' ? ` in Booth ${boothFilter}` : ''} · ages as of {formatDisplayDate(asOfDate)}
              {summary.upcoming > 0 ? ` · ${summary.upcoming} under 18` : ''}
              {summary.unknownAge > 0 ? ` · ${summary.unknownAge} with unknown age` : ''}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleFileChange} />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-emerald-200 text-emerald-700 bg-emerald-50/50 text-xs font-semibold rounded-xl hover:bg-emerald-50 transition-colors"
              >
                <span className="material-icons-outlined text-base">upload_file</span>
                Import CSV
              </button>
              <button
                type="button"
                onClick={handleExport}
                disabled={filtered.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-emerald-200 text-emerald-700 bg-emerald-50/50 text-xs font-semibold rounded-xl hover:bg-emerald-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span className="material-icons-outlined text-base">download</span>
                Export CSV
              </button>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-gray-500 text-xs font-semibold rounded-xl hover:bg-gray-50 transition-colors"
                title="Download a sample CSV for importing"
              >
                <span className="material-icons-outlined text-base">description</span>
                Template
              </button>
            </div>
          </div>
        </section>

        {/* Voter list */}
        <section aria-label="Voters">
          {voters === null ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-10 text-center text-sm text-gray-400">
              <span className="material-icons-outlined text-3xl animate-spin block mx-auto mb-2">progress_activity</span>
              Loading voters…
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-10 text-center">
              <span className="material-icons-outlined text-4xl text-gray-300">person_search</span>
              <p className="text-sm font-semibold text-gray-600 mt-2">No voters found</p>
              <p className="text-xs text-gray-400 mt-1 max-w-md mx-auto">
                {activeVoters.length === 0
                  ? `No voters in Firebase project ${BOOTH_PROJECT_ID} yet. Add your first voter, import a CSV, or load sample voters to get started.`
                  : 'Try clearing the search or filters, or changing the age as of date.'}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {hasActiveFilters && (
                  <button type="button" onClick={resetFilters} className="px-4 py-2 border border-gray-200 text-gray-600 text-xs font-semibold rounded-xl hover:bg-gray-50">
                    Clear filters
                  </button>
                )}
                <button type="button" onClick={() => setModal({ mode: 'add' })} className="px-4 py-2 bg-emerald-700 text-white text-xs font-semibold rounded-xl hover:bg-emerald-800">
                  Add Voter
                </button>
                {activeVoters.length === 0 && !hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleSeedSample}
                    disabled={seeding}
                    className="px-4 py-2 border border-emerald-200 text-emerald-700 bg-emerald-50/50 text-xs font-semibold rounded-xl hover:bg-emerald-50 transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
                  >
                    <span className="material-icons-outlined text-base">auto_awesome</span>
                    {seeding ? 'Loading sample voters…' : `Load Sample Voters (${SAMPLE_VOTER_COUNT})`}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-gray-50/80 border-b border-gray-100 text-[10px] uppercase tracking-widest text-gray-400">
                        <th className="px-4 py-3 font-bold">Sl</th>
                        <th className="px-4 py-3 font-bold">Voter</th>
                        <th className="px-4 py-3 font-bold">EPIC No.</th>
                        <th className="px-4 py-3 font-bold">Gender</th>
                        <th className="px-4 py-3 font-bold">Age (as of {formatDisplayDate(asOfDate)})</th>
                        <th className="px-4 py-3 font-bold">Mobile</th>
                        <th className="px-4 py-3 font-bold">House / Village</th>
                        <th className="px-4 py-3 font-bold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {paged.map(voter => {
                        const age = ageById.get(voter.id) ?? null
                        const group = getAgeGroup(age)
                        return (
                          <tr key={voter.id} className="hover:bg-emerald-50/30 transition-colors align-top">
                            <td className="px-4 py-3.5 text-xs text-gray-400 font-mono">{voter.serial_no ?? '—'}</td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white text-[11px] font-bold shrink-0">
                                  {getInitials(voter.full_name)}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-gray-800 leading-tight">{voter.full_name}</p>
                                  {voter.relative_name && <p className="text-[11px] text-gray-400 mt-0.5">{voter.relative_name}</p>}
                                  {voter.ward_or_village && <p className="text-[10px] text-gray-400 md:hidden">{voter.ward_or_village}</p>}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-xs font-mono text-gray-600 whitespace-nowrap">{voter.epic_no || <span className="text-gray-300">—</span>}</td>
                            <td className="px-4 py-3.5 text-xs text-gray-600 whitespace-nowrap">{voter.gender || <span className="text-gray-300">—</span>}</td>
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <span className="text-sm font-bold text-gray-800 tabular-nums">
                                {age === null ? <span className="text-gray-400 font-semibold">N/A</span> : `${age} yrs`}
                              </span>
                              <span className={`ml-1.5 inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border align-middle ${getAgeGroupBadgeClass(group)}`}>
                                {getAgeGroupLabel(group)}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-xs text-gray-600 whitespace-nowrap">
                              {voter.mobile_no ? (
                                <a href={`tel:${voter.mobile_no}`} className="hover:text-emerald-700">{voter.mobile_no}</a>
                              ) : (
                                <span className="text-gray-300">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-gray-600">
                              <p className="font-medium text-gray-700">{voter.house_no || <span className="text-gray-300 font-normal">—</span>}</p>
                              {voter.ward_or_village && <p className="text-[11px] text-gray-400">{voter.ward_or_village}</p>}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => setModal({ mode: 'edit', voter })}
                                  aria-label={`Edit ${voter.full_name}`}
                                  title="Edit voter"
                                  className="w-8 h-8 rounded-lg text-emerald-700 hover:bg-emerald-50 flex items-center justify-center transition-colors"
                                >
                                  <span className="material-icons-outlined text-lg">edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleArchive(voter)}
                                  aria-label={`Archive ${voter.full_name}`}
                                  title="Archive voter"
                                  className="w-8 h-8 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors"
                                >
                                  <span className="material-icons-outlined text-lg">archive</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile cards */}
              <div className="md:hidden space-y-3">
                {paged.map(voter => {
                  const age = ageById.get(voter.id) ?? null
                  const group = getAgeGroup(age)
                  return (
                    <div key={voter.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                            {getInitials(voter.full_name)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-gray-800 leading-tight">{voter.full_name}</p>
                            {voter.relative_name && <p className="text-[11px] text-gray-400 mt-0.5 truncate">{voter.relative_name}</p>}
                            <p className="text-[11px] font-mono text-gray-400 mt-0.5">
                              {voter.epic_no || 'No EPIC'} · Booth {voter.booth_no}
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-lg font-bold text-gray-800 leading-none tabular-nums">
                            {age === null ? <span className="text-gray-400 text-sm font-semibold">N/A</span> : `${age} yrs`}
                          </p>
                          <span className={`mt-1 inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${getAgeGroupBadgeClass(group)}`}>
                            {getAgeGroupLabel(group)}
                          </span>
                        </div>
                      </div>
                      <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-500 min-w-0">
                          {voter.gender && <span>{voter.gender}</span>}
                          {voter.mobile_no && (
                            <a href={`tel:${voter.mobile_no}`} className="inline-flex items-center gap-1 hover:text-emerald-700">
                              <span className="material-icons-outlined text-sm">phone</span>
                              {voter.mobile_no}
                            </a>
                          )}
                          {(voter.house_no || voter.ward_or_village) && (
                            <span className="inline-flex items-center gap-1">
                              <span className="material-icons-outlined text-sm">home</span>
                              {[voter.house_no, voter.ward_or_village].filter(Boolean).join(', ')}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setModal({ mode: 'edit', voter })}
                            aria-label={`Edit ${voter.full_name}`}
                            className="w-8 h-8 rounded-lg text-emerald-700 bg-emerald-50 flex items-center justify-center"
                          >
                            <span className="material-icons-outlined text-base">edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleArchive(voter)}
                            aria-label={`Archive ${voter.full_name}`}
                            className="w-8 h-8 rounded-lg text-gray-400 bg-gray-50 hover:text-red-600 hover:bg-red-50 flex items-center justify-center"
                          >
                            <span className="material-icons-outlined text-base">archive</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Pagination */}
              {filtered.length > PAGE_SIZE && (
                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={currentPage <= 1}
                    className="inline-flex items-center gap-1 px-3 py-2 bg-white border border-gray-200 text-gray-600 text-xs font-semibold rounded-xl hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <span className="material-icons-outlined text-base">chevron_left</span>
                    Previous
                  </button>
                  <span className="text-xs text-gray-500">
                    Page <span className="font-bold text-gray-700">{currentPage}</span> of {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage >= totalPages}
                    className="inline-flex items-center gap-1 px-3 py-2 bg-white border border-gray-200 text-gray-600 text-xs font-semibold rounded-xl hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Next
                    <span className="material-icons-outlined text-base">chevron_right</span>
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        <p className="text-center text-[11px] text-gray-400">
          {reloading
            ? 'Refreshing voters…'
            : `Ages calculated dynamically · nothing stored as a static age · Synced with Firebase (${BOOTH_PROJECT_ID})`}
        </p>
      </main>

      {/* Add / Edit modal */}
      {modal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={modal.mode === 'edit' ? 'Edit voter' : 'Add voter'}
            className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 px-5 sm:px-6 py-4 border-b border-gray-100 shrink-0">
              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  {modal.mode === 'edit' ? 'Edit Voter' : 'Add New Voter'}
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  {modal.mode === 'edit'
                    ? 'Update details — age recalculates automatically.'
                    : 'Add each voter only once. Check EPIC No. to avoid duplicates.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Close"
                className="text-gray-400 hover:text-gray-600 transition-colors shrink-0"
              >
                <span className="material-icons-outlined text-2xl">close</span>
              </button>
            </div>
            <div className="overflow-y-auto px-5 sm:px-6 py-5">
              <VoterForm
                key={modal.mode === 'edit' ? modal.voter.id : 'new-voter'}
                initial={modal.mode === 'edit' ? modal.voter : null}
                defaultBooth={boothFilter !== 'all' ? boothFilter : boothOptions[0] ?? '261'}
                asOfDate={asOfDate}
                onSubmit={handleSave}
                onCancel={() => setModal(null)}
              />
            </div>
          </div>
        </div>
      )}

      {/* CSV import preview modal */}
      {importState && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => { if (!importing) setImportState(null) }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Import voters"
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 px-5 sm:px-6 py-4 border-b border-gray-100 shrink-0">
              <div>
                <h2 className="text-lg font-bold text-gray-800">Import Voters from CSV</h2>
                <p className="text-xs text-gray-400 mt-0.5 truncate">{importState.fileName}</p>
              </div>
              <button
                type="button"
                onClick={() => setImportState(null)}
                disabled={importing}
                aria-label="Close"
                className="text-gray-400 hover:text-gray-600 transition-colors shrink-0 disabled:opacity-40"
              >
                <span className="material-icons-outlined text-2xl">close</span>
              </button>
            </div>

            <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-emerald-50 border border-emerald-100 rounded-2xl px-4 py-3">
                  <p className="text-2xl font-bold text-emerald-800 leading-none">{importState.voters.length}</p>
                  <p className="text-[11px] font-semibold text-emerald-700 mt-1">Rows ready to import</p>
                </div>
                <div className={`${importState.errors.length > 0 ? 'bg-amber-50 border-amber-100' : 'bg-gray-50 border-gray-100'} border rounded-2xl px-4 py-3`}>
                  <p className={`text-2xl font-bold leading-none ${importState.errors.length > 0 ? 'text-amber-700' : 'text-gray-500'}`}>{importState.errors.length}</p>
                  <p className={`text-[11px] font-semibold mt-1 ${importState.errors.length > 0 ? 'text-amber-700' : 'text-gray-400'}`}>Notes / skipped rows</p>
                </div>
              </div>

              {importState.errors.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 max-h-36 overflow-y-auto">
                  <ul className="text-[11px] text-amber-800 space-y-1 leading-relaxed">
                    {importState.errors.map((err, i) => (
                      <li key={i}>• {err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {importState.voters.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Preview (first 5 rows)</p>
                  <div className="rounded-2xl border border-gray-100 divide-y divide-gray-50">
                    {importState.voters.slice(0, 5).map((v, i) => (
                      <div key={i} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-gray-800 truncate">{v.full_name}</p>
                          <p className="text-[10px] text-gray-400 font-mono">{v.epic_no || 'No EPIC'} · Booth {v.booth_no}</p>
                        </div>
                        <span className="text-[10px] text-gray-500 shrink-0">
                          {v.dob ? `DOB ${v.dob}` : v.base_age != null && v.added_year != null ? `${v.base_age}y in ${v.added_year}` : 'Age N/A'}
                        </span>
                      </div>
                    ))}
                    {importState.voters.length > 5 && (
                      <p className="px-3.5 py-2 text-[10px] text-gray-400">+ {importState.voters.length - 5} more rows</p>
                    )}
                  </div>
                </div>
              )}

              <p className="text-[11px] text-gray-500 leading-relaxed">
                Rows with an EPIC No. that already exists will <b>update</b> that voter; all other rows are <b>added</b>.
                Ages are recalculated from DOB (or the base age + recorded year for legacy rows).
              </p>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-3 px-5 sm:px-6 py-4 border-t border-gray-100 shrink-0">
              <button
                type="button"
                onClick={() => setImportState(null)}
                disabled={importing}
                className="flex-1 py-3 border border-gray-200 text-gray-600 font-semibold text-sm rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={importing || importState.voters.length === 0}
                className="flex-1 py-3 bg-emerald-700 text-white font-semibold text-sm rounded-xl hover:bg-emerald-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                <span className="material-icons-outlined text-base">upload_file</span>
                {importing ? 'Importing…' : `Import ${importState.voters.length} Voter${importState.voters.length === 1 ? '' : 's'}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-[70] px-4 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2 max-w-[92vw] ${
            toast.kind === 'success' ? 'bg-emerald-800 text-white' : 'bg-red-700 text-white'
          }`}
        >
          <span className="material-icons-outlined text-lg shrink-0">
            {toast.kind === 'success' ? 'check_circle' : 'error'}
          </span>
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  )
}
