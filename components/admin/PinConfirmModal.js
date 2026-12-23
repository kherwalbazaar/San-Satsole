import { useState, useEffect } from 'react'
import { isAdminPassword } from '../../lib/admin'

export default function PinConfirmModal({
  open,
  title,
  message,
  confirmLabel,
  loading = false,
  t,
  onCancel,
  onConfirm,
}) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setPin('')
      setError('')
    }
  }, [open])

  if (!open) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!isAdminPassword(pin)) {
      setError(t('Invalid Admin PIN.', 'ଭୁଲ୍ ଆଡମିନ୍ PIN।'))
      return
    }
    setError('')
    onConfirm()
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
      onClick={loading ? undefined : onCancel}
    >
      <form
        onSubmit={handleSubmit}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-sm bg-white rounded-2xl p-5 shadow-2xl space-y-4 border border-red-100"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
            <span className="material-icons-outlined text-xl">delete_forever</span>
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-gray-900">{title}</h3>
            <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{message}</p>
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            {t('Enter Admin PIN to Confirm', 'ନିଶ୍ଚିତ କରିବାକୁ ଆଡମିନ୍ PIN ଦିଅନ୍ତୁ')}
          </label>
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            value={pin}
            onChange={e => {
              setPin(e.target.value)
              if (error) setError('')
            }}
            placeholder={t('Enter 8-digit Admin PIN', '୮-ଅଙ୍କ ଆଡମିନ୍ PIN ଦିଅନ୍ତୁ')}
            className="w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
          />
          {error && <p className="text-[11px] font-semibold text-red-600 mt-1">{error}</p>}
        </div>

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="flex-1 py-2.5 border border-gray-200 text-gray-600 font-semibold text-sm rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            {t('Cancel', 'ବାତିଲ')}
          </button>
          <button
            type="submit"
            disabled={loading || !pin.trim()}
            className="flex-1 py-2.5 bg-red-600 text-white font-semibold text-sm rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
          >
            <span className="material-icons-outlined text-base">delete</span>
            {loading ? t('Deleting...', 'ହଟାଯାଉଛି...') : (confirmLabel || t('Confirm Delete', 'ହଟାନ୍ତୁ'))}
          </button>
        </div>
      </form>
    </div>
  )
}
