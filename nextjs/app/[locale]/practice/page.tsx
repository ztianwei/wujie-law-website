import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { Link } from '@/lib/i18n/navigation'

export async function generateMetadata() {
  const t = await getTranslations('practice')
  return { title: `${t('pageTitle')} — 武婕律师` }
}

interface Case { type: string; text: string; outcome: string }
interface Area  { id: string; num: string; title: string; en: string; badge?: string; body: string; cases: Case[] }

export default function PracticePage() {
  const t = useTranslations('practice')
  const tC = useTranslations('cta')
  const tN = useTranslations('nav')
  const areas = t.raw('areas') as Area[]

  return (
    <>
      {/* Page hero */}
      <div className="bg-[var(--color-navy-dark)] px-8 pt-16 pb-14 relative">
        <div className="absolute bottom-0 left-0 right-0 h-px bg-white/8" />
        <div className="max-w-[1140px] mx-auto">
          <nav className="flex gap-2 text-[.74rem] text-white/30 mb-5">
            <Link href="/" className="text-white/55 hover:text-white">首页</Link><span>/</span>
            <span className="text-white/70">{t('pageTitle')}</span>
          </nav>
          <h1 className="font-serif text-white mb-1">{t('pageTitle')}</h1>
          <p className="text-white/50 text-[.95rem]">{t('pageDesc')}</p>
        </div>
      </div>

      {/* Jump nav */}
      <div className="bg-white border-b border-[var(--color-border)] px-8 py-4 sticky top-[72px] z-40">
        <div className="max-w-[1140px] mx-auto flex gap-2 flex-wrap items-center">
          <span className="text-[.7rem] text-[var(--color-text-muted)] font-bold tracking-[.1em] uppercase mr-2">{t('jumpLabel')}</span>
          {areas.map(a => (
            <a key={a.id} href={`#${a.id}`}
              className="text-[.78rem] px-3 py-1 border border-[var(--color-border)] rounded-[6px] text-[var(--color-text-mid)]
                hover:border-[var(--color-blue)] hover:text-[var(--color-blue)] transition-all">
              {a.num} {a.title.split('/')[0]}
            </a>
          ))}
        </div>
      </div>

      {/* Practice area sections */}
      {areas.map((area, idx) => (
        <section key={area.id} id={area.id}
          className={`py-16 px-8 scroll-mt-[120px] ${idx % 2 === 0 ? 'bg-[var(--color-bg)]' : 'bg-white'}`}>
          <div className="max-w-[1140px] mx-auto grid md:grid-cols-[200px_1fr] gap-14 items-start">
            {/* Label column */}
            <div className="md:sticky md:top-[calc(72px+120px+1.5rem)]">
              <div className="font-serif text-[3.5rem] font-bold text-[var(--color-border-dk)] leading-none mb-1">{area.num}</div>
              <h2 className="font-serif text-[1.25rem] mb-1 leading-[1.3] whitespace-pre-line">{area.title}</h2>
              <span className="block text-[.72rem] text-[var(--color-text-muted)] mb-3 leading-[1.4]">{area.en}</span>
              {area.badge && (
                <span className="inline-block bg-[var(--color-blue)] text-white text-[.66rem] px-[.65rem] py-[.28rem] rounded-[6px] font-semibold">{area.badge}</span>
              )}
            </div>

            {/* Body column */}
            <div>
              <p className="text-[.97rem] text-[var(--color-text-mid)] leading-[1.9] mb-6">{area.body}</p>

              {area.cases.length > 0 && (
                <div>
                  <p className="text-[.68rem] font-bold tracking-[.12em] uppercase text-[var(--color-text-muted)] mb-4">{t('caseResultsTitle')}</p>
                  <div className="space-y-4">
                    {area.cases.map((c, ci) => (
                      <div key={ci} className="bg-white border border-[var(--color-border)] rounded-[10px] p-5 shadow-[var(--shadow-sm)]">
                        <p className="text-[.7rem] font-bold tracking-[.08em] uppercase text-[var(--color-blue)] mb-2">{c.type}</p>
                        <p className="text-[.9rem] text-[var(--color-text-mid)] leading-[1.8] mb-3">{c.text}</p>
                        <span className="inline-block bg-[var(--color-blue)] text-white text-[.72rem] px-3 py-1 rounded-[3px] font-semibold">{c.outcome}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-6">
                <Link href="/contact"
                  className="inline-block bg-[var(--color-blue)] text-white font-semibold px-6 py-3 rounded-[6px] hover:bg-blue-700 transition-colors">
                  {t('consultCta')}
                </Link>
              </div>
            </div>
          </div>
        </section>
      ))}

      <section className="py-24 px-8 bg-[var(--color-navy-dark)] text-center">
        <h2 className="font-serif text-white mb-3">{tC('headline')}</h2>
        <p className="text-white/65 max-w-[520px] mx-auto mb-9">{tC('body')}</p>
        <div className="flex gap-4 justify-center flex-wrap">
          <Link href="/contact" className="inline-block bg-[var(--color-gold)] text-white font-semibold px-8 py-3 rounded-[6px] hover:bg-[var(--color-gold-light)] transition-all">{tC('primary')}</Link>
          <Link href="/qa" className="inline-block border border-white/40 text-white font-semibold px-8 py-3 rounded-[6px] hover:bg-white/10 transition-all">{tN('qa')}</Link>
        </div>
      </section>
    </>
  )
}
