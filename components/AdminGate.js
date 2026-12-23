import { useState, useEffect } from 'react'
import { isAdminPassword, isAdminUnlocked, setAdminUnlocked, ADMIN_LOCK_EVENT } from '../lib/admin'

/**
 * Password gate for admin screens. Unlock state is persisted in sessionStorage
 * so refreshing an open admin screen stays unlocked, while clicking the Admin
 * navigation item resets it to prompt for the password again.
 * Children can be a render prop: (children) => children({ lock }).
 */
export default function AdminGate({ t, children }) {
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [unlocked, setUnlocked] = useState(false)
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    setUnlocked(isAdminUnlocked())
    setChecked(true)
    const onLock = () => {
      setUnlocked(false)
      setPassword('')
      setError('')
      setShowPassword(false)
    }
    window.addEventListener(ADMIN_LOCK_EVENT, onLock)
    return () => window.removeEventListener(ADMIN_LOCK_EVENT, onLock)
  }, [])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (isAdminPassword(password)) {
      setAdminUnlocked(true)
      setUnlocked(true)
      setPassword('')
      setError('')
    } else {
      setError(t('Incorrect password. Access denied.', 'ଭୁଲ ପାସୱାର୍ଡ। ପ୍ରବେଶ ମନା।'))
    }
  }

  const lock = () => {
    setAdminUnlocked(false)
    setUnlocked(false)
    setPassword('')
    setError('')
    setShowPassword(false)
  }

  if (!checked) {
    return null
  }

  if (unlocked) {
    return typeof children === 'function' ? children({ lock }) : children
  }

  return (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
        <span className="material-icons-outlined text-3xl">lock</span>
      </div>
      <h2 className="text-lg font-bold text-gray-800 text-center mt-4">
        {t('Admin Login', 'ଆଡମିନ୍ ଲଗଇନ୍')}
      </h2>
      <p className="text-xs text-gray-400 text-center mt-1 leading-relaxed">
        {t(
          'Enter the admin password to manage families, members, notifications and voter data.',
          'ପରିବାର, ସଦସ୍ୟ, ସୂଚନା ଓ ଭୋଟର ତଥ୍ୟ ପରିଚାଳନା କରିବାକୁ ଆଡମିନ୍ ପାସୱାର୍ଡ ଦିଅନ୍ତୁ।'
        )}
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3" noValidate>
        <label htmlFor="admin-password" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
          {t('Password', 'ପାସୱାର୍ଡ')}
        </label>
        <div className="relative">
          <input
            id="admin-password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={e => {
              setPassword(e.target.value)
              if (error) setError('')
            }}
            inputMode="numeric"
            autoComplete="current-password"
            autoFocus
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={error ? 'admin-password-error' : undefined}
            placeholder={t('Enter admin password', 'ଆଡମିନ୍ ପାସୱାର୍ଡ ଦିଅନ୍ତୁ')}
            className={`w-full pl-3 pr-11 py-3 border rounded-xl text-sm font-semibold tracking-wider text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent ${
              error ? 'border-red-300 bg-red-50/40' : 'border-gray-200 bg-gray-50'
            }`}
          />
          <button
            type="button"
            onClick={() => setShowPassword(v => !v)}
            aria-label={showPassword ? t('Hide password', 'ପାସୱାର୍ଡ ଲୁଚାନ୍ତୁ') : t('Show password', 'ପାସୱାର୍ଡ ଦେଖନ୍ତୁ')}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
          >
            <span className="material-icons-outlined text-xl">{showPassword ? 'visibility_off' : 'visibility'}</span>
          </button>
        </div>

        {error && (
          <p id="admin-password-error" role="alert" className="text-xs font-semibold text-red-600 flex items-center gap-1.5">
            <span className="material-icons-outlined text-base">error</span>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={!password.trim()}
          className="w-full py-3 bg-emerald-700 text-white font-semibold text-sm rounded-xl hover:bg-emerald-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
        >
          <span className="material-icons-outlined text-base">lock_open</span>
          {t('Unlock Admin', 'ଆଡମିନ୍ ଖୋଲନ୍ତୁ')}
        </button>
      </form>

      <p className="text-[10px] text-gray-400 text-center mt-4">
        {t('Authorized admins only.', 'କେବଳ ଅଧିକୃତ ଆଡମିନ୍ ଙ୍କ ପାଇଁ।')}
      </p>
    </section>
  )
}
