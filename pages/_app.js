import { useEffect } from 'react'
import { useRouter } from 'next/router'
import '../styles/globals.css'
import Sidebar from '../components/Sidebar'
import { syncAllDataToLocalStorage } from '../lib/offlineSync'

const PREFETCH_ROUTES = [
  '/',
  '/families',
  '/people',
  '/leadership',
  '/notifications',
  '/admin',
  '/admin/families',
  '/admin/members',
  '/admin/unmapping',
  '/admin/leaders',
  '/admin/excel',
]

export default function App({ Component, pageProps }) {
  const router = useRouter()

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }

    syncAllDataToLocalStorage()
    PREFETCH_ROUTES.forEach((route) => {
      router.prefetch(route).catch(() => {})
    })

    const onOnline = () => {
      syncAllDataToLocalStorage()
    }
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [router])

  return (
    <>
      <Component {...pageProps} />
      <Sidebar />
    </>
  )
}
