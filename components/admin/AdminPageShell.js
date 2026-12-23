import Head from 'next/head'
import Link from 'next/link'
import { useState, useEffect } from 'react'
import AdminGate from '../AdminGate'
import BottomNav from '../BottomNav'

export default function AdminPageShell({ titleEn, titleOd, backHref = '/admin', renderHeaderAction, children }) {
  const [lang, setLang] = useState('en')
  const t = (en, od) => (lang === 'en' ? en : od)

  useEffect(() => {
    const saved = sessionStorage.getItem('lang')
    if (saved) setLang(saved)
  }, [])

  return (
    <div className="min-h-screen bg-green-50">
      <Head>
        <title>{t(titleEn, titleOd)} — San Satsole</title>
      </Head>

      <div className="bg-emerald-800 text-white border-b border-emerald-700/60 px-4 py-3 shadow-sm sticky top-0 z-30">
        <div className="max-w-md mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={backHref}
              className="text-emerald-100 hover:text-white shrink-0"
              aria-label={t('Back', 'ଫେରନ୍ତୁ')}
            >
              <span className="material-icons-outlined text-2xl">arrow_back</span>
            </Link>
            <h1 className="text-lg font-bold text-white truncate">{t(titleEn, titleOd)}</h1>
          </div>
          {renderHeaderAction ? renderHeaderAction(t) : null}
        </div>
      </div>

      <main className="max-w-md mx-auto px-4 pt-4 pb-28">
        <AdminGate t={t}>
          {({ lock }) => children({ t, lock })}
        </AdminGate>
      </main>

      <BottomNav lang={lang} t={t} />
    </div>
  )
}
