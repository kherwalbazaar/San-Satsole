import { useState } from 'react'
import { compressImageToDataUrl } from '../lib/adminCatalog'

export default function PhotoField({ value, onChange, t, inputCls = '' }) {
  const [processing, setProcessing] = useState(false)
  const [imgError, setImgError] = useState(false)

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setProcessing(true)
    setImgError(false)
    try {
      const dataUrl = await compressImageToDataUrl(file)
      onChange(dataUrl)
    } catch {
      alert(t('Could not read the selected image.', 'ଫଟୋ ପଢ଼ିହେଲା ନାହିଁ।'))
    } finally {
      setProcessing(false)
    }
  }

  const showImg = Boolean(value?.trim()) && !imgError

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <div className="w-14 h-16 rounded-xl border border-gray-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
          {showImg ? (
            <img
              src={value}
              alt="Member photo"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="material-icons-outlined text-2xl text-gray-300">person</span>
          )}
        </div>
        <div className="flex-1 space-y-1.5 min-w-0">
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold hover:bg-emerald-100 transition-colors cursor-pointer">
              <span className="material-icons-outlined text-sm">photo_camera</span>
              {processing ? t('Processing...', 'ପ୍ରସ୍ତୁତ ହେଉଛି...') : t('Choose Photo', 'ଫଟୋ ବାଛନ୍ତୁ')}
              <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
            </label>
            {value && (
              <button
                type="button"
                onClick={() => {
                  setImgError(false)
                  onChange('')
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 border border-red-200 text-xs font-semibold hover:bg-red-100 transition-colors"
              >
                <span className="material-icons-outlined text-sm">delete</span>
                {t('Remove', 'ହଟାନ୍ତୁ')}
              </button>
            )}
          </div>
          <input
            type="url"
            value={value && value.startsWith('data:') ? '' : value || ''}
            onChange={e => {
              setImgError(false)
              onChange(e.target.value)
            }}
            placeholder={t('Or paste photo URL (optional)', 'କିମ୍ବା ଫଟୋ URL ଦିଅନ୍ତୁ')}
            className={inputCls || 'w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500'}
          />
        </div>
      </div>
    </div>
  )
}
