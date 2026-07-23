'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

export default function ConsultForm() {
  const t = useTranslations('contact')
  const [status, setStatus] = useState<'idle'|'loading'|'done'>('idle')

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setStatus('loading')
    const data = Object.fromEntries(new FormData(e.currentTarget))
    await fetch('/api/consult', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    setStatus('done')
  }

  if (status === 'done') {
    return (
      <div className="p-4 bg-green-50 border border-green-400 rounded-[6px] text-[.88rem] text-green-800">
        {t('successMsg')}
      </div>
    )
  }

  const inputCls = `w-full px-4 py-3 border-[1.5px] border-[var(--color-border)] rounded-[6px]
    font-sans text-[.9rem] text-[var(--color-text)] bg-[var(--color-bg)]
    focus:outline-none focus:border-[var(--color-blue)] focus:shadow-[0_0_0_3px_rgba(26,86,219,.11)]
    focus:bg-white transition-all duration-200`

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label className="block text-[.84rem] font-semibold text-[var(--color-text)] mb-[.35rem]">
          {t('nameLabel')} <span className="text-[var(--color-blue)]">*</span>
        </label>
        <input name="name" required className={inputCls} autoComplete="name" />
      </div>
      <div>
        <label className="block text-[.84rem] font-semibold text-[var(--color-text)] mb-[.35rem]">
          {t('phoneLabel2')} <span className="text-[var(--color-blue)]">*</span>
        </label>
        <input name="phone" type="tel" required className={inputCls} autoComplete="tel" />
      </div>
      <div>
        <label className="block text-[.84rem] font-semibold text-[var(--color-text)] mb-[.35rem]">
          {t('caseLabel')}
        </label>
        <textarea name="case_background" rows={4} className={inputCls} style={{ resize: 'vertical' }} />
        <p className="text-[.74rem] text-[var(--color-text-muted)] mt-1 leading-[1.5]">{t('caseNote')}</p>
      </div>
      <div>
        <label className="block text-[.84rem] font-semibold text-[var(--color-text)] mb-[.35rem]">
          {t('requestLabel')}
        </label>
        <textarea name="request" rows={3} className={inputCls} style={{ resize: 'vertical' }} />
        <p className="text-[.74rem] text-[var(--color-text-muted)] mt-1 leading-[1.5]">{t('requestNote')}</p>
      </div>
      <button
        type="submit"
        disabled={status === 'loading'}
        className="w-full py-[.9rem] bg-[var(--color-blue)] text-white font-semibold text-[.95rem] rounded-[6px]
          hover:bg-blue-700 transition-colors disabled:opacity-60"
      >
        {status === 'loading' ? '提交中…' : t('submitBtn')}
      </button>
      <p className="text-[.74rem] text-[var(--color-text-muted)] leading-[1.6] pt-3 border-t border-[var(--color-border)]">
        {t('formDisclaimer')}
      </p>
    </form>
  )
}
