'use client'

import { useTranslations } from 'next-intl'
import { Link } from '@/lib/i18n/navigation'
import { useState } from 'react'

export default function QaForm() {
  const t = useTranslations('qa')
  const tc = useTranslations('contact')
  const [status, setStatus] = useState<'idle'|'loading'|'done'>('idle')

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setStatus('loading')
    const data = Object.fromEntries(new FormData(e.currentTarget))
    await fetch('/api/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    setStatus('done')
  }

  const inputCls = `w-full px-4 py-3 border-[1.5px] border-[var(--color-border)] rounded-[6px]
    font-sans text-[.9rem] bg-[var(--color-bg)]
    focus:outline-none focus:border-[var(--color-blue)] focus:shadow-[0_0_0_3px_rgba(26,86,219,.11)]
    focus:bg-white transition-all`

  if (status === 'done') {
    return <div className="p-4 bg-green-50 border border-green-400 rounded-[6px] text-[.88rem] text-green-800">{t('successMsg')}</div>
  }

  return (
    <div className="bg-white border border-[var(--color-border)] rounded-[10px] p-8 shadow-[var(--shadow)] sticky top-[calc(72px+1.5rem)]">
      <h3 className="font-serif text-[1.2rem] font-bold text-[var(--color-text)] mb-1">{t('formTitle')}</h3>
      <p className="text-[.82rem] text-[var(--color-text-muted)] leading-[1.55] mb-6">
        {t('formNote')}{' '}
        <Link href="/contact" className="text-[var(--color-blue)] font-semibold">{t('formNoteLink')}</Link>。
      </p>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="block text-[.82rem] font-semibold mb-1">{t('nameLabel')}</label>
          <input name="name" className={inputCls} placeholder={t('namePlaceholder')} />
        </div>
        <div>
          <label className="block text-[.82rem] font-semibold mb-1">{t('emailLabel')}</label>
          <input name="email" type="email" className={inputCls} placeholder={t('emailPlaceholder')} />
        </div>
        <div>
          <label className="block text-[.82rem] font-semibold mb-1">
            {t('questionLabel')} <span className="text-[var(--color-blue)]">*</span>
          </label>
          <textarea name="question" rows={5} required className={inputCls} style={{ resize: 'vertical' }} />
        </div>
        <button type="submit" disabled={status === 'loading'}
          className="w-full py-3 bg-[var(--color-blue)] text-white font-semibold rounded-[6px] hover:bg-blue-700 transition-colors disabled:opacity-60">
          {t('submitBtn')}
        </button>
        <p className="text-[.74rem] text-[var(--color-text-muted)] leading-[1.55] pt-3 border-t border-[var(--color-border)]">
          {t('formDisclaimer')}
        </p>
      </form>
      <div className="mt-4 bg-[var(--color-navy-dark)] rounded-[6px] p-5 text-center">
        <p className="text-white/72 text-[.9rem] mb-3">{tc('urgency').slice(0, 30)}…</p>
        <Link href="/contact"
          className="inline-block bg-[var(--color-gold)] text-white font-semibold text-[.82rem] px-4 py-2 rounded-[6px] hover:bg-[var(--color-gold-light)] transition-colors">
          {t('urgentCta')}
        </Link>
      </div>
    </div>
  )
}
