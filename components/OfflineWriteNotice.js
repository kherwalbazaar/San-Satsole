import { useOnlineStatus } from '../lib/localCache'

export default function OfflineWriteNotice({ t, className = '' }) {
  const isOnline = useOnlineStatus()
  if (isOnline) return null

  return (
    <div
      role="status"
      className={`bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 ${className}`}
    >
      <span className="material-icons-outlined text-base text-amber-600 shrink-0">wifi_off</span>
      <span>
        {t(
          'Offline mode: Internet connection is required to add, edit, or delete data.',
          'ଅଫଲାଇନ୍ ମୋଡ୍: ତଥ୍ୟ ଯୋଡିବା, ସମ୍ପାଦନା କିମ୍ବା ହଟାଇବା ପାଇଁ ଇଣ୍ଟରନେଟ୍ ଆବଶ୍ୟକ।'
        )}
      </span>
    </div>
  )
}
