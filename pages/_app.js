import { useEffect } from 'react'
import '../styles/globals.css'
import Sidebar from '../components/Sidebar'

export default function App({ Component, pageProps }) {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
    }
  }, [])

  return (
    <>
      <Component {...pageProps} />
      <Sidebar />
    </>
  )
}
