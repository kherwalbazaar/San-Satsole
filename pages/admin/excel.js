import Link from 'next/link'
import { useState, useEffect, useMemo, useRef } from 'react'
import AdminPageShell from '../../components/admin/AdminPageShell'
import { fetchAllFamilies, getCachedFamiliesSync, importMembersFromExcelRows } from '../../lib/families'
import { memberCountOf } from '../../lib/adminCatalog'
import { useOnlineStatus } from '../../lib/localCache'
import OfflineWriteNotice from '../../components/OfflineWriteNotice'
import {
  analyzeExcelImport,
  downloadMembersTemplateExcel,
  exportMembersToExcel,
  parseMembersExcelFile,
} from '../../lib/memberExcel'

function ExcelAdminView({ t }) {
  const isOnline = useOnlineStatus()
  const [families, setFamilies] = useState(null)
  const [fileName, setFileName] = useState('')
  const [parsedRows, setParsedRows] = useState(null)
  const [parseErrors, setParseErrors] = useState([])
  const [onDuplicate, setOnDuplicate] = useState('update')
  const [importing, setImporting] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const fileInputRef = useRef(null)

  useEffect(() => {
    let active = true
    const cached = getCachedFamiliesSync()
    if (Array.isArray(cached)) setFamilies(cached)
    fetchAllFamilies()
      .then(data => { if (active) setFamilies(data) })
      .catch(() => { if (active) setFamilies(prev => prev || []) })
    return () => { active = false }
  }, [])

  const totalMembers = useMemo(
    () => (families || []).reduce((sum, f) => sum + memberCountOf(f), 0),
    [families]
  )

  const preview = useMemo(() => {
    if (!parsedRows || !families) return null
    return analyzeExcelImport(parsedRows, families)
  }, [parsedRows, families])

  const handleExport = () => {
    if (!families) return
    setErrorMsg('')
    const count = exportMembersToExcel(families)
    setStatusMsg(t(`Exported ${count} members to Excel.`, `${count} ଜଣ ସଦସ୍ୟଙ୍କୁ Excel ରେ ରପ୍ତାନି କରାଗଲା।`))
  }

  const handleTemplate = () => {
    setErrorMsg('')
    downloadMembersTemplateExcel()
    setStatusMsg(t('Downloaded Excel template.', 'Excel ଟେମ୍ପଲେଟ୍ ଡାଉନଲୋଡ୍ ହୋଇଛି।'))
  }

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setErrorMsg('')
    setStatusMsg('')
    try {
      const { rows, errors } = await parseMembersExcelFile(file)
      setFileName(file.name)
      setParsedRows(rows)
      setParseErrors(errors)
    } catch (err) {
      setErrorMsg(t('Failed to read Excel file: ', 'Excel ଫାଇଲ୍ ପଢ଼ିବାରେ ବିଫଳ: ') + (err?.message || ''))
      setParsedRows(null)
      setParseErrors([])
    }
  }

  const handleConfirmImport = async () => {
    if (!parsedRows || parsedRows.length === 0 || !families) return
    setImporting(true)
    setErrorMsg('')
    setStatusMsg('')
    try {
      const res = await importMembersFromExcelRows(parsedRows, families, { onDuplicate })
      setFamilies(res.families)
      setParsedRows(null)
      setParseErrors([])
      setFileName('')
      setStatusMsg(
        t(
          `Import complete: ${res.added} added, ${res.updated} updated, ${res.skipped} skipped (${res.createdFamilies} new families).`,
          `ଆମଦାନୀ ସମ୍ପୂର୍ଣ୍ଣ: ${res.added} ଯୋଗ, ${res.updated} ଅପଡେଟ୍, ${res.skipped} ବାଦ୍ (${res.createdFamilies} ନୂଆ ପରିବାର)।`
        )
      )
    } catch (err) {
      setErrorMsg(t('Import failed: ', 'ଆମଦାନୀ ବିଫଳ: ') + (err?.message || ''))
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="space-y-4">
      <section className="bg-emerald-800 text-white rounded-2xl p-4 shadow-md">
        <p className="text-green-200 text-[10px] font-bold uppercase tracking-widest">
          {t('Admin · Excel', 'ଆଡମିନ୍ · Excel')}
        </p>
        <p className="text-xl font-bold mt-0.5">
          {families === null ? '…' : totalMembers} {t('Members', 'ସଦସ୍ୟ')}
          <span className="text-sm font-medium text-emerald-200 ml-2">
            ({families === null ? '…' : families.length} {t('Families', 'ପରିବାର')})
          </span>
        </p>
      </section>

      {statusMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl px-3.5 py-2.5 space-y-2">
          <p>{statusMsg}</p>
          <Link
            href="/admin/unmapping"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-[11px] font-bold hover:bg-emerald-800 transition-colors"
          >
            <span className="material-icons-outlined text-sm">link_off</span>
            {t('Open Unmapping', 'ଅନମ୍ୟାପିଂ ଖୋଲନ୍ତୁ')}
          </Link>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-xl px-3.5 py-2.5">
          {errorMsg}
        </div>
      )}

      <section className="bg-gradient-to-r from-[#fff5eb] via-white to-[#edf7ef] rounded-2xl border border-amber-200/80 shadow-sm p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-orange-500 to-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <span className="material-icons-outlined text-xl">download</span>
          </div>
          <div>
            <h2 className="text-sm font-bold text-gray-800">{t('Export Members (Excel)', 'ସଦସ୍ୟ Excel ରପ୍ତାନି')}</h2>
            <p className="text-[11px] text-gray-600">
              {t('Download all village members or a blank Excel template.', 'ସମସ୍ତ ସଦସ୍ୟ ତାଲିକା କିମ୍ବା ଖାଲି Excel ଟେମ୍ପଲେଟ୍ ଡାଉନଲୋଡ୍ କରନ୍ତୁ।')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            disabled={families === null}
            className="w-full py-2.5 px-3 bg-emerald-700 text-white text-xs font-bold rounded-xl hover:bg-emerald-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-sm"
          >
            <span className="material-icons-outlined text-base">table_view</span>
            {t('Export Excel (.xlsx)', 'Excel ରପ୍ତାନି (.xlsx)')}
          </button>
          <button
            type="button"
            onClick={handleTemplate}
            className="w-full py-2.5 px-3 bg-white border border-gray-200 text-gray-700 text-xs font-bold rounded-xl hover:bg-gray-50 transition-colors flex items-center justify-center gap-1.5"
          >
            <span className="material-icons-outlined text-base">description</span>
            {t('Download Template', 'ଟେମ୍ପଲେଟ୍ ଡାଉନଲୋଡ୍')}
          </button>
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 space-y-3.5">
        <OfflineWriteNotice t={t} />
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center shrink-0">
            <span className="material-icons-outlined text-xl">upload_file</span>
          </div>
          <div>
            <h2 className="text-sm font-bold text-gray-800">{t('Import Members (Excel)', 'ସଦସ୍ୟ Excel ଆମଦାନୀ')}</h2>
            <p className="text-[11px] text-gray-500">
              {t('Imported members arrive in Quick Actions → Unmapping so Admin can fill full details and map to a Head.', 'ଆମଦାନୀ ସଦସ୍ୟ Quick Actions → Unmapping ରେ ରହିବେ, ଯେଉଁଠାରୁ ଆଡମିନ୍ ସମ୍ପୂର୍ଣ୍ଣ ତଥ୍ୟ ଓ ମୁଖିଆ ମ୍ୟାପିଂ କରିପାରିବେ।')}
            </p>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={families === null || importing}
          className="w-full py-3 px-4 border-2 border-dashed border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50 text-emerald-800 text-xs font-bold rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <span className="material-icons-outlined text-lg">folder_open</span>
          {fileName
            ? `${t('Selected', 'ବଛା ଯାଇଛି')}: ${fileName}`
            : t('Choose Excel File (.xlsx / .xls / .csv)', 'Excel ଫାଇଲ୍ ବାଛନ୍ତୁ (.xlsx / .xls / .csv)')}
        </button>

        {parsedRows && preview && (
          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-2">
                <p className="text-base font-bold text-gray-800">{preview.totalRows}</p>
                <p className="text-[10px] font-semibold text-gray-500">{t('Rows', 'ଧାଡ଼ି')}</p>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2">
                <p className="text-base font-bold text-emerald-800">{preview.newMembers}</p>
                <p className="text-[10px] font-semibold text-emerald-700">{t('New', 'ନୂଆ')}</p>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-2">
                <p className="text-base font-bold text-amber-800">{preview.existingMembers}</p>
                <p className="text-[10px] font-semibold text-amber-700">{t('Existing', 'ପୁରୁଣା')}</p>
              </div>
              <div className="bg-sky-50 border border-sky-200 rounded-xl p-2">
                <p className="text-base font-bold text-sky-800">{preview.newFamilies}</p>
                <p className="text-[10px] font-semibold text-sky-700">{t('New Families', 'ନୂଆ ପରିବାର')}</p>
              </div>
            </div>

            {preview.existingMembers > 0 && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 space-y-1.5">
                <p className="text-[11px] font-bold text-gray-700">
                  {t('When a member already exists:', 'ଯଦି ସଦସ୍ୟ ପୂର୍ବରୁ ଅଛନ୍ତି:')}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setOnDuplicate('update')}
                    className={`flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-bold border transition-colors ${
                      onDuplicate === 'update'
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-white text-gray-600 border-gray-200'
                    }`}
                  >
                    {t('Update Existing', 'ଅପଡେଟ୍ କରନ୍ତୁ')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOnDuplicate('skip')}
                    className={`flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-bold border transition-colors ${
                      onDuplicate === 'skip'
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-white text-gray-600 border-gray-200'
                    }`}
                  >
                    {t('Skip Duplicates', 'ବାଦ୍ ଦିଅନ୍ତୁ')}
                  </button>
                </div>
              </div>
            )}

            {parsedRows.length > 0 && (
              <div className="border border-gray-200 rounded-xl divide-y divide-gray-100 overflow-hidden">
                <div className="bg-gray-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  {t('Preview (first 5 rows)', 'ପୂର୍ବାବଲୋକନ (ପ୍ରଥମ ୫ଟି)')}
                </div>
                {parsedRows.slice(0, 5).map((r, i) => (
                  <div key={i} className="px-3 py-2 text-xs flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-gray-800 truncate">{r.member.name}</p>
                      <p className="text-[11px] text-gray-500 truncate">
                        {t('Family', 'ପରିବାର')}: {r.familyHead}
                        {r.houseNo ? ` · ${t('House', 'ଘର')} ${r.houseNo}` : ''}
                        {r.member.serialNo ? ` · ${t('Sl', 'କ୍ର.')} ${r.member.serialNo}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 text-[10px] font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">
                      {r.member.role}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {parseErrors.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-1">
                <p className="text-[11px] font-bold text-amber-800">
                  {t('Notes', 'ସୂଚନା')} ({parseErrors.length})
                </p>
                {parseErrors.slice(0, 5).map((e, i) => (
                  <p key={i} className="text-[11px] text-amber-700">{e}</p>
                ))}
              </div>
            )}

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setParsedRows(null)
                  setParseErrors([])
                  setFileName('')
                }}
                disabled={importing}
                className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-xs font-bold rounded-xl hover:bg-gray-50 transition-colors"
              >
                {t('Cancel', 'ବାତିଲ')}
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={!isOnline || importing || parsedRows.length === 0}
                className="flex-1 py-2.5 bg-emerald-700 text-white text-xs font-bold rounded-xl hover:bg-emerald-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                <span className="material-icons-outlined text-base">cloud_upload</span>
                {importing ? t('Importing...', 'ଆମଦାନୀ ହେଉଛି...') : t('Confirm Import', 'ଆମଦାନୀ ନିଶ୍ଚିତ କରନ୍ତୁ')}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

export default function AdminExcelPage() {
  return (
    <AdminPageShell
      titleEn="Export & Import (Excel)"
      titleOd="Excel ରପ୍ତାନି ଓ ଆମଦାନୀ"
    >
      {({ t }) => <ExcelAdminView t={t} />}
    </AdminPageShell>
  )
}
