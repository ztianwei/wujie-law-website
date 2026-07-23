import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import Image from 'next/image'
import { Link } from '@/lib/i18n/navigation'
import AnimateIn from '@/components/AnimateIn'

export async function generateMetadata() {
  const t = await getTranslations('about')
  return { title: `${t('pageTitle')} — 武婕律师` }
}

const sections = ['intro','education','roles','fields','experience','philosophy'] as const

export default function AboutPage() {
  const t = useTranslations('about')

  const quickLabels = t.raw('quickLabels') as Record<string, string>
  const quickInfo   = t.raw('quickInfo')   as Record<string, string>
  const introTable  = t.raw('introTable')  as { labels: Record<string,string> } & Record<string,string>
  const eduRows     = t.raw('education')   as Array<Record<string,string>>
  const eduLabels   = t.raw('eduLabels')   as Record<string,string>

  return (
    <>
      {/* Page hero */}
      <div className="bg-[var(--color-navy-dark)] px-8 pt-16 pb-14 relative">
        <div className="absolute bottom-0 left-0 right-0 h-px bg-white/8" />
        <div className="max-w-[1140px] mx-auto">
          <nav className="flex gap-2 text-[.74rem] text-white/30 mb-5">
            <Link href="/" className="text-white/55 hover:text-white">{t('../../breadcrumb.home')}</Link>
            <span>/</span>
            <span className="text-white/70">{t('pageTitle')}</span>
          </nav>
          <h1 className="font-serif text-white mb-1">{t('pageTitle')}</h1>
          <p className="text-white/50 text-[.95rem]">{t('pageDesc')}</p>
        </div>
      </div>

      <section className="py-16 px-8 bg-white">
        <div className="max-w-[1140px] mx-auto flex gap-18 items-start" style={{ gap: '4.5rem' }}>

          {/* Sidebar */}
          <aside className="w-[220px] flex-shrink-0 sticky top-[calc(72px+1.5rem)]">
            <Image src="/img/headshot-sidebar.jpeg" alt={t('../../photoAlt')}
              width={220} height={293} className="w-full rounded-[10px] mb-5 object-cover object-top" />

            {/* Section nav */}
            <nav className="flex flex-col gap-0.5 mb-4">
              {sections.map((s, i) => (
                <a key={s} href={`#${s}`}
                  className="flex items-center gap-2 px-3 py-[.7rem] rounded-[6px] text-[.88rem] text-[var(--color-text-muted)]
                    hover:bg-[var(--color-bg)] hover:text-[var(--color-text)] transition-colors border-l-2 border-transparent">
                  <span className="text-[.65rem] text-[var(--color-blue)] font-bold min-w-[16px]">{String(i+1).padStart(2,'0')}</span>
                  {t(`sections.${s}`)}
                </a>
              ))}
            </nav>

            {/* Quick info */}
            <div className="bg-[var(--color-bg)] border border-[var(--color-border)] rounded-[6px] p-4 mb-4">
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[.76rem]">
                {Object.keys(quickLabels).map(k => (
                  <>
                    <dt key={`dt-${k}`} className="text-[var(--color-blue)] font-bold py-[.2rem] whitespace-nowrap">{quickLabels[k]}</dt>
                    <dd key={`dd-${k}`} className="text-[var(--color-text-mid)] py-[.2rem] break-all">{quickInfo[k]}</dd>
                  </>
                ))}
              </dl>
            </div>

            <Link href="/contact"
              className="block text-center bg-[var(--color-blue)] text-white font-semibold py-3 rounded-[6px] hover:bg-blue-700 transition-colors">
              {t('consult')}
            </Link>
          </aside>

          {/* Content */}
          <article className="flex-1 max-w-[700px]">

            {/* 01 个人简介 */}
            <div id="intro" className="pb-14 border-b border-[var(--color-border)] scroll-mt-24">
              <div className="flex items-center gap-3 mb-6">
                <span className="w-[30px] h-[30px] bg-[var(--color-blue)] text-white rounded-full flex items-center justify-center text-[.7rem] font-bold">01</span>
                <h2 className="font-serif text-[1.4rem]">{t('sections.intro')}</h2>
              </div>
              <table className="w-full border-collapse rounded-[10px] overflow-hidden text-[.88rem] mb-6">
                <tbody>
                  {Object.keys(introTable.labels).map(k => (
                    <tr key={k} className="even:bg-[var(--color-bg)]">
                      <td className="px-5 py-3 font-semibold text-[var(--color-text)] whitespace-nowrap w-[140px]">
                        {introTable.labels[k]}
                      </td>
                      <td className="px-5 py-3 text-[var(--color-text-mid)]">{introTable[k]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-[var(--color-text-mid)] leading-[1.95]">{t('introBio')}</p>
            </div>

            {/* 02 教育背景 */}
            <div id="education" className="py-14 border-b border-[var(--color-border)] scroll-mt-24">
              <div className="flex items-center gap-3 mb-6">
                <span className="w-[30px] h-[30px] bg-[var(--color-blue)] text-white rounded-full flex items-center justify-center text-[.7rem] font-bold">02</span>
                <h2 className="font-serif text-[1.4rem]">{t('sections.education')}</h2>
              </div>
              <table className="w-full border-collapse rounded-[10px] overflow-hidden text-[.92rem]">
                <thead>
                  <tr className="bg-[var(--color-navy-dark)] text-white">
                    {Object.values(eduLabels).map(l => (
                      <th key={l} className="px-5 py-3 text-left font-semibold text-[.78rem] tracking-[.04em]">{l}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {eduRows.map((row, i) => (
                    <tr key={i} className={i % 2 === 1 ? 'bg-[var(--color-bg)]' : 'bg-white'}>
                      {Object.keys(eduLabels).map(k => (
                        <td key={k} className={`px-5 py-4 text-[var(--color-text-mid)] leading-[1.6] ${k==='degree' ? 'font-semibold text-[var(--color-text)] whitespace-nowrap' : ''}`}>
                          {row[k]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 03 社会职务 */}
            <div id="roles" className="py-14 border-b border-[var(--color-border)] scroll-mt-24">
              <div className="flex items-center gap-3 mb-6">
                <span className="w-[30px] h-[30px] bg-[var(--color-blue)] text-white rounded-full flex items-center justify-center text-[.7rem] font-bold">03</span>
                <h2 className="font-serif text-[1.4rem]">{t('sections.roles')}</h2>
              </div>

              <p className="text-[.74rem] font-bold tracking-[.1em] uppercase text-[var(--color-blue)] mb-3">{t('rolesTitle')}</p>
              <div className="flex flex-col gap-2 mb-7">
                {(t.raw('rolesHighlighted') as string[]).map((r, i) => (
                  <div key={i} className="flex gap-3 px-4 py-3 bg-[var(--color-navy-light)] border border-[rgba(26,86,219,.25)] rounded-[6px] text-[.9rem] text-[var(--color-text-mid)]">
                    <span className="text-[var(--color-blue)] font-bold flex-shrink-0">★</span>{r}
                  </div>
                ))}
                {(t.raw('roles') as string[]).map((r, i) => (
                  <div key={i} className="flex gap-3 px-4 py-3 bg-[var(--color-bg)] border border-[var(--color-border)] rounded-[6px] text-[.9rem] text-[var(--color-text-mid)]">
                    <span className="text-[var(--color-blue)] font-bold flex-shrink-0">—</span>{r}
                  </div>
                ))}
              </div>

              <p className="text-[.74rem] font-bold tracking-[.1em] uppercase text-[var(--color-blue)] mb-3">{t('certsTitle')}</p>
              <div className="flex flex-col gap-2">
                {(t.raw('certs') as string[]).map((c, i) => (
                  <div key={i} className="flex gap-3 px-4 py-3 bg-[var(--color-bg)] border border-[var(--color-border)] rounded-[6px] text-[.9rem] text-[var(--color-text-mid)]">
                    <span className="text-[var(--color-blue)] font-bold flex-shrink-0">—</span>{c}
                  </div>
                ))}
              </div>
            </div>

            {/* 04 专业领域 */}
            <div id="fields" className="py-14 border-b border-[var(--color-border)] scroll-mt-24">
              <div className="flex items-center gap-3 mb-6">
                <span className="w-[30px] h-[30px] bg-[var(--color-blue)] text-white rounded-full flex items-center justify-center text-[.7rem] font-bold">04</span>
                <h2 className="font-serif text-[1.4rem]">{t('sections.fields')}</h2>
              </div>
              <p className="text-[var(--color-text-mid)] leading-[1.95] mb-4">{t('practiceFieldsBody1')}</p>
              <p className="text-[var(--color-text-mid)] leading-[1.95] mb-4">{t('practiceFieldsBody2')}</p>
              <p className="text-[var(--color-text-mid)] leading-[1.95]">{t('practiceFieldsBody3')}</p>
            </div>

            {/* 05 执业经历 */}
            <div id="experience" className="py-14 border-b border-[var(--color-border)] scroll-mt-24">
              <div className="flex items-center gap-3 mb-6">
                <span className="w-[30px] h-[30px] bg-[var(--color-blue)] text-white rounded-full flex items-center justify-center text-[.7rem] font-bold">05</span>
                <h2 className="font-serif text-[1.4rem]">{t('sections.experience')}</h2>
              </div>

              {/* Outcomes */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                {(t.raw('outcomes') as string[]).map((o, i) => (
                  <div key={i} className="bg-[var(--color-blue)] text-white text-[.88rem] font-medium text-center py-3 px-4 rounded-[6px]">{o}</div>
                ))}
              </div>

              {/* Case achievement */}
              <div className="border-l-0 border border-[var(--color-border)] rounded-[10px] bg-[var(--color-bg)] p-6 mb-4">
                <h4 className="font-serif font-bold text-[.98rem] text-[var(--color-text)] mb-2">{t('caseTitle')}</h4>
                <p className="text-[.92rem] text-[var(--color-text-muted)] leading-[1.8]">{t('caseBody')}</p>
              </div>

              {/* CCTV */}
              <div className="border border-[var(--color-border)] rounded-[10px] bg-[var(--color-bg)] p-6 mb-4">
                <h4 className="font-serif font-bold text-[.98rem] text-[var(--color-text)] mb-2">{t('teachingTitle')}</h4>
                <p className="text-[.92rem] text-[var(--color-text-muted)] leading-[1.8] mb-4">{t('teachingBody')}</p>
                <div className="rounded-[6px] overflow-hidden border border-[var(--color-border)]">
                  <Image src="/img/media-cctv.jpeg" alt={t('ctvCaption')} width={620} height={350} className="w-full object-cover" />
                  <p className="text-center text-[.72rem] text-[var(--color-text-muted)] py-2 bg-[var(--color-bg)]">{t('ctvCaption')}</p>
                </div>
              </div>

              {/* Speaking photos */}
              <div className="grid grid-cols-2 gap-3">
                <Image src="/img/speaking-podium.jpeg" alt="武婕律师演讲" width={320} height={240} className="w-full rounded-[6px] object-cover" />
                <Image src="/img/speaking-stage.jpeg"  alt="武婕律师演讲" width={320} height={240} className="w-full rounded-[6px] object-cover" />
              </div>
            </div>

            {/* 06 执业理念 */}
            <div id="philosophy" className="py-14 scroll-mt-24">
              <div className="flex items-center gap-3 mb-6">
                <span className="w-[30px] h-[30px] bg-[var(--color-blue)] text-white rounded-full flex items-center justify-center text-[.7rem] font-bold">06</span>
                <h2 className="font-serif text-[1.4rem]">{t('sections.philosophy')}</h2>
              </div>
              <p className="text-[var(--color-text-mid)] leading-[1.95] mb-5">{t('philoBody1')}</p>
              <blockquote className="bg-[var(--color-bg)] p-5 rounded-[6px] mb-5">
                <span className="font-serif text-[1.1rem] text-[var(--color-text)] leading-[1.6] italic block">"{t('philoQuote')}"</span>
                <cite className="block text-[.76rem] text-[var(--color-text-muted)] not-italic mt-2">—— {t('philoQuoteSource')}</cite>
              </blockquote>
              <p className="text-[var(--color-text-mid)] leading-[1.95]">{t('philoBody2')}</p>
            </div>

          </article>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-8 bg-[var(--color-navy-dark)] text-center">
        <h2 className="font-serif text-white mb-3">
          {useTranslations('cta')('headline')}
        </h2>
        <p className="text-white/65 max-w-[520px] mx-auto mb-9">{useTranslations('cta')('body')}</p>
        <div className="flex gap-4 justify-center flex-wrap">
          <Link href="/contact" className="inline-block bg-[var(--color-gold)] text-white font-semibold px-8 py-3 rounded-[6px] hover:bg-[var(--color-gold-light)] transition-all">
            {useTranslations('cta')('primary')}
          </Link>
          <Link href="/practice" className="inline-block border border-white/40 text-white font-semibold px-8 py-3 rounded-[6px] hover:bg-white/10 transition-all">
            {useTranslations('nav')('practice')}
          </Link>
        </div>
      </section>
    </>
  )
}
