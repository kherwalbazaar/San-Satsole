import { useState, useEffect } from 'react'
import { addFamilyMember } from '../../lib/families'
import {
  GENDER_OPTIONS,
  MARITAL_OPTIONS,
  EDUCATION_OPTIONS,
  RELATION_OPTIONS,
  RELIGION_OPTIONS,
  getFamilyCategory,
  translateCategory,
  buildNewMemberData,
  normalizeMobile,
  isValidMobileInput,
  adminInputCls,
  adminLabelCls,
} from '../../lib/adminCatalog'

const EMPTY_FORM = {
  familyId: '',
  name: '',
  mobile: '',
  serialNo: '',
  dob: '',
  gender: '',
  marital: '',
  relation: '',
  religion: '',
  education: '',
  occupation: '',
}

export default function AddMemberModal({ open, families, initialFamilyId = '', t, onClose, onAdded }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    const fallbackId = initialFamilyId || (families && families[0]?.id) || ''
    setForm({ ...EMPTY_FORM, familyId: fallbackId })
  }, [open, initialFamilyId, families])

  if (!open) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.familyId || !form.name.trim() || !isValidMobileInput(form.mobile)) return
    setSaving(true)
    try {
      const member = buildNewMemberData(form)
      await addFamilyMember(form.familyId, member)
      onAdded(form.familyId, member)
      onClose()
    } catch (err) {
      alert('Failed to add member: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <form
        onSubmit={handleSubmit}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-2xl p-5 shadow-xl max-h-[88vh] overflow-y-auto space-y-3.5"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-800">{t('Add Member', 'ସଦସ୍ୟ ଯୋଡନ୍ତୁ')}</h3>
            <p className="text-[11px] text-gray-400">
              {t('Add a new member to the selected family.', 'ବଛା ଯାଇଥିବା ପରିବାରରେ ନୂଆ ସଦସ୍ୟ ଯୋଡନ୍ତୁ।')}
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <span className="material-icons-outlined text-2xl">close</span>
          </button>
        </div>

        <div>
          <label className={adminLabelCls}>{t('Family', 'ପରିବାର')}</label>
          <select
            value={form.familyId}
            onChange={e => setForm(p => ({ ...p, familyId: e.target.value }))}
            required
            className={adminInputCls}
          >
            <option value="">{t('Select family', 'ପରିବାର ବାଛନ୍ତୁ')}</option>
            {(families || []).map(f => (
              <option key={f.id} value={f.id}>
                {f.headName} ({f.familyId}) — {translateCategory(getFamilyCategory(f), t)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={adminLabelCls}>{t('Full Name', 'ପୂରା ନାମ')}</label>
          <input
            value={form.name}
            onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
            required
            placeholder={t('Enter full name', 'ପୂରା ନାମ ଦିଅନ୍ତୁ')}
            className={adminInputCls}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={adminLabelCls}>{t('Mobile Number', 'ମୋବାଇଲ ନମ୍ବର')}</label>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={form.mobile}
              onChange={e => setForm(p => ({ ...p, mobile: normalizeMobile(e.target.value) }))}
              placeholder={t('10-digit mobile number (optional)', '୧୦-ଅଙ୍କ ବିଶିଷ୍ଟ ମୋବାଇଲ ନମ୍ବର')}
              className={`${adminInputCls} tracking-wider`}
            />
            {!isValidMobileInput(form.mobile) && (
              <p className="text-[10px] text-red-500 mt-1">{t('Mobile number must be 10 digits', 'ମୋବାଇଲ ନମ୍ବର ୧୦ ଅଙ୍କର ହେବା ଆବଶ୍ୟକ')}</p>
            )}
          </div>
          <div>
            <label className={adminLabelCls}>{t('Booth Serial No.', 'ବୁଥ୍ କ୍ରମିକ ନଂ')}</label>
            <input
              value={form.serialNo}
              onChange={e => setForm(p => ({ ...p, serialNo: e.target.value }))}
              placeholder={t('Booth list Sl. No.', 'ବୁଥ୍ କ୍ରମିକ ନଂ')}
              className={adminInputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={adminLabelCls}>{t('Date of Birth', 'ଜନ୍ମ ତାରିଖ')}</label>
            <input
              type="date"
              value={form.dob}
              onChange={e => setForm(p => ({ ...p, dob: e.target.value }))}
              className={adminInputCls}
            />
          </div>
          <div>
            <label className={adminLabelCls}>{t('Gender', 'ଲିଙ୍ଗ')}</label>
            <select
              value={form.gender}
              onChange={e => setForm(p => ({ ...p, gender: e.target.value }))}
              className={adminInputCls}
            >
              <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
              {GENDER_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={adminLabelCls}>{t('Marital Status', 'ବିବାହ ସ୍ଥିତି')}</label>
            <select
              value={form.marital}
              onChange={e => setForm(p => ({ ...p, marital: e.target.value }))}
              className={adminInputCls}
            >
              <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
              {MARITAL_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={adminLabelCls}>{t('Relation with Head', 'ମୁଖିଆଙ୍କ ସହ ସମ୍ପର୍କ')}</label>
            <select
              value={form.relation}
              onChange={e => setForm(p => ({ ...p, relation: e.target.value }))}
              className={adminInputCls}
            >
              <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
              {RELATION_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={adminLabelCls}>{t('Religion', 'ଧର୍ମ')}</label>
          <select
            value={form.religion}
            onChange={e => setForm(p => ({ ...p, religion: e.target.value }))}
            className={adminInputCls}
          >
            <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
            {RELIGION_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={adminLabelCls}>{t('Education', 'ଶିକ୍ଷା')}</label>
            <select
              value={form.education}
              onChange={e => setForm(p => ({ ...p, education: e.target.value }))}
              className={adminInputCls}
            >
              <option value="">{t('Select', 'ବାଛନ୍ତୁ')}</option>
              {EDUCATION_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{t(o.en, o.od)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={adminLabelCls}>{t('Occupation', 'ବୃତ୍ତି')}</label>
            <input
              value={form.occupation}
              onChange={e => setForm(p => ({ ...p, occupation: e.target.value }))}
              placeholder={t('Farmer, Student...', 'ଚାଷୀ, ଛାତ୍ର...')}
              className={adminInputCls}
            />
          </div>
        </div>

        <div className="pt-2 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 border border-gray-200 text-gray-600 font-semibold text-sm rounded-xl hover:bg-gray-50 transition-colors"
          >
            {t('Cancel', 'ବାତିଲ')}
          </button>
          <button
            type="submit"
            disabled={saving || !form.familyId || !form.name.trim() || !isValidMobileInput(form.mobile)}
            className="flex-1 py-2.5 bg-emerald-700 text-white font-semibold text-sm rounded-xl hover:bg-emerald-800 transition-colors disabled:opacity-50"
          >
            {saving ? t('Saving...', 'ସେଭ୍ ହେଉଛି...') : t('Add Member', 'ସଦସ୍ୟ ଯୋଡନ୍ତୁ')}
          </button>
        </div>
      </form>
    </div>
  )
}
