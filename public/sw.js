const CACHE = 'satsole-pwa-v4'

const PRECACHE_URLS = [
  '/',
  '/families',
  '/people',
  '/admin',
  '/admin/families',
  '/admin/members',
  '/admin/unmapping',
  '/admin/leaders',
  '/admin/excel',
  '/notifications',
  '/leadership',
  '/manifest.json',
  '/gemini-svg.svg',
  '/village.png',
  '/aadhaar-bg.png',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/apple-touch-icon.png'
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url))))
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))
      )
    })
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  const url = event.request.url
  // Skip HMR / webpack dev streams so live code updates are never stale
  if (url.includes('webpack-hmr') || url.includes('hot-update')) return

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone()
            caches.open(CACHE).then((cache) => cache.put(event.request, clone))
          }
          return response
        })
        .catch(() => caches.match(event.request).then((matched) => matched || caches.match('/')))
    )
    return
  }

  // Always fetch Next.js chunks network-first, falling back to cache when offline
  if (url.includes('/_next/')) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone()
            caches.open(CACHE).then((cache) => cache.put(event.request, clone))
          }
          return response
        })
        .catch(() => caches.match(event.request))
    )
    return
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request).then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone()
          caches.open(CACHE).then((cache) => cache.put(event.request, clone))
        }
        return response
      })
    })
  )
})
