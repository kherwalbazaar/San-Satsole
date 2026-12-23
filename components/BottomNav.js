import Link from 'next/link'
import { useRouter } from 'next/router'
import { lockAdminSession } from '../lib/admin'

export default function BottomNav({ lang, t }) {
  const router = useRouter()

  const items = [
    { href: '/', icon: 'home', label: t('Home', 'ହୋମ୍'), match: router.pathname === '/' },
    { href: '/families', icon: 'diversity_3', label: t('Families', 'ପରିବାର'), match: router.pathname.startsWith('/families') || router.pathname.startsWith('/family') || router.pathname === '/add-family' },
    { href: '/people', icon: 'person', label: t('People', 'ଲୋକ'), match: router.pathname === '/people' },
    { href: '/admin', icon: 'admin_panel_settings', label: t('Admin', 'ଆଡମିନ୍'), match: router.pathname === '/admin' || router.pathname.startsWith('/admin/') || router.pathname === '/more' }
  ]

  return (
    <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 py-2.5 shadow-xl z-50">
      <div className="max-w-md mx-auto flex justify-around items-center">
        {items.map((item, i) => (
          item.href === '#' ? (
            <span key={i} className="flex flex-col items-center gap-0.5 text-gray-300 cursor-not-allowed">
              <span className="material-icons-outlined text-2xl">{item.icon}</span>
              <span className="text-[10px] tracking-wide">{item.label}</span>
            </span>
          ) : (
            <Link
              key={i}
              href={item.href}
              onClick={item.href === '/admin' ? () => lockAdminSession() : undefined}
              className={`flex flex-col items-center gap-0.5 transition-colors ${item.match ? 'text-emerald-700 font-medium' : 'text-gray-400 hover:text-emerald-700'}`}
            >
              <span className="material-icons-outlined text-2xl">{item.icon}</span>
              <span className="text-[10px] tracking-wide">{item.label}</span>
            </Link>
          )
        ))}
      </div>
    </nav>
  )
}
