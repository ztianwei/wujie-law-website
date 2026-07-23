'use client'

import { useTranslations } from 'next-intl'
import { Link } from '@/lib/i18n/navigation'
import { useState } from 'react'

interface Book { tag: string; title: string; publisher: string; body: string; link: string }

const sampleArticles = [
  { platform: '微信公众号', title: '家人被刑事拘留了，第一时间应该怎么做？', date: '2025年3月', href: '#' },
  { platform: '微信公众号', title: '什么是死刑复核？律师能在这个阶段做什么？', date: '2025年1月', href: '#' },
  { platform: '微信公众号', title: '不认罪能获得无罪判决吗？', date: '2024年11月', href: '#' },
  { platform: '微信公众号', title: '什么情况下可以申请再审？申诉程序详解', date: '2024年9月', href: '#' },
  { platform: '微信公众号', title: '侦查阶段如何保护自己——拘留后的权利清单', date: '2024年7月', href: '#' },
  { platform: '微信公众号', title: '取保候审申请的条件与技巧', date: '2024年5月', href: '#' },
]

export default function PublicationsPage() {
  const t = useTranslations('publications')
  const [tab, setTab] = useState<'books'|'articles'>('books')
  const books = t.raw('books') as Book[]

  return (
    <>
      <div className="bg-[var(--color-navy-dark)] px-8 pt-16 pb-14">
        <div className="max-w-[1140px] mx-auto">
          <nav className="flex gap-2 text-[.74rem] text-white/30 mb-5">
            <Link href="/" className="text-white/55 hover:text-white">首页</Link><span>/</span>
            <span className="text-white/70">{t('pageTitle')}</span>
          </nav>
          <h1 className="font-serif text-white mb-1">{t('pageTitle')}</h1>
          <p className="text-white/50 text-[.95rem]">{t('pageDesc')}</p>
        </div>
      </div>

      <section className="py-16 px-8 bg-white min-h-[60vh]">
        <div className="max-w-[1140px] mx-auto">
          {/* Tab bar */}
          <div className="flex border-b-2 border-[var(--color-border)] mb-10">
            {(['books','articles'] as const).map(k => (
              <button key={k} onClick={() => setTab(k)}
                className={`px-7 py-4 font-semibold text-[.9rem] border-b-2 -mb-0.5 transition-colors
                  ${tab===k ? 'text-[var(--color-blue)] border-[var(--color-blue)]' : 'text-[var(--color-text-muted)] border-transparent hover:text-[var(--color-text)]'}`}>
                {k === 'books' ? t('tab1') : t('tab2')}
              </button>
            ))}
          </div>

          {tab === 'books' && (
            <div className="space-y-0 border border-[var(--color-border)] rounded-[10px] overflow-hidden">
              {books.map((b, i) => (
                <div key={i} className={`p-7 ${i > 0 ? 'border-t border-[var(--color-border)]' : ''} hover:bg-[var(--color-bg)] transition-colors`}>
                  <p className="text-[.66rem] font-bold tracking-[.1em] uppercase text-[var(--color-blue)] mb-2">{b.tag}</p>
                  <h3 className="font-serif text-[1.05rem] font-bold text-[var(--color-text)] mb-1">{b.title}</h3>
                  <p className="text-[.8rem] text-[var(--color-text-muted)] mb-4">{b.publisher}</p>
                  <p className="text-[.88rem] text-[var(--color-text-mid)] leading-[1.75] mb-4">{b.body}</p>
                  <a href={b.link} className="text-[.8rem] text-[var(--color-blue)] font-semibold hover:underline">{t('details')}</a>
                </div>
              ))}
              <div className="px-7 py-4 bg-[var(--color-bg)] text-[.82rem] text-[var(--color-text-muted)]">{t('addMore')}</div>
            </div>
          )}

          {tab === 'articles' && (
            <>
              <div className="bg-[var(--color-navy-light)] border border-[rgba(26,86,219,.2)] rounded-[6px] px-5 py-4 text-[.88rem] text-[var(--color-text-mid)] mb-8">
                {t('wechatNotice')}
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                {sampleArticles.map((a, i) => (
                  <a key={i} href={a.href} target="_blank" rel="noopener noreferrer"
                    className="block bg-white border border-[var(--color-border)] rounded-[10px] p-6 hover:shadow-[var(--shadow)] hover:-translate-y-0.5 transition-all">
                    <span className="inline-block text-[.64rem] font-bold tracking-[.08em] uppercase text-white bg-[var(--color-navy-mid)] px-2 py-1 rounded-[3px] mb-3">{a.platform}</span>
                    <h3 className="font-serif text-[.95rem] font-bold text-[var(--color-text)] leading-[1.45] mb-2">{a.title}</h3>
                    <p className="text-[.74rem] text-[var(--color-text-muted)] mb-4">{a.date}</p>
                    <span className="text-[.78rem] text-[var(--color-blue)] font-semibold">{t('readMore')}</span>
                  </a>
                ))}
              </div>
              <p className="mt-6 text-[.82rem] text-[var(--color-text-muted)] px-4 py-3 bg-[var(--color-bg)] border border-[var(--color-border)] rounded-[6px]">
                以上为示例条目，实际文章链接及公众号名称待提供后更新。
              </p>
            </>
          )}
        </div>
      </section>
    </>
  )
}
