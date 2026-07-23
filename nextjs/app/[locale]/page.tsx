import { useTranslations } from 'next-intl'
import { getTranslations, getLocale } from 'next-intl/server'
import { Link } from '@/lib/i18n/navigation'
import Image from 'next/image'
import AnimateIn from '@/components/AnimateIn'
import HeroParallax from '@/components/HeroParallax'
import { getArticles, getVideos } from '@/lib/content'

export async function generateMetadata() {
  const t = await getTranslations('hero')
  return { title: `${t('name')} · ${t('overline')}` }
}

export default async function HomePage() {
  const t = useTranslations
  const tH = t('hero')
  const tTr = t('trust')
  const tV = t('value')
  const tP = t('practiceSection')
  const tTe = t('teaser')
  const tQ = t('quote')
  const tL = t('latestContent')
  const tC = t('cta')
  const locale = await getLocale()

  const [articles, videos] = await Promise.all([getArticles(), getVideos()])
  const recentArticles = articles.slice(0, 2)
  const recentVideos = videos.slice(0, 2)

  const practiceAreas = tP.raw('areas') as Array<{ id: string; badge?: string; title: string; desc: string }>

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="relative min-h-[calc(100vh-72px)] bg-[var(--color-navy-dark)] flex items-center overflow-hidden">
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 60% 70% at 80% 40%, rgba(26,86,219,.12) 0%, transparent 65%)' }} />

        {/* diagonal cut bottom */}
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-white pointer-events-none"
          style={{ clipPath: 'polygon(0 100%, 100% 100%, 100% 0)' }} />

        <div className="relative z-10 max-w-[820px] mx-auto px-8 py-24 w-full">
          <HeroParallax>
            <p className="text-[.7rem] font-semibold tracking-[.2em] uppercase text-white/42 mb-5">
              {tH('overline')}
            </p>
            <h1 className="font-serif font-bold text-white leading-[1.18] mb-2"
              style={{ fontSize: 'clamp(3.8rem, 8.5vw, 6.5rem)' }}>
              {tH('name')}
              {tH('nameTitle') && (
                <span className="block font-sans font-medium text-white/38 tracking-[.16em] uppercase mt-3"
                  style={{ fontSize: 'clamp(.75rem, 1.4vw, .95rem)' }}>
                  {tH('nameTitle')}
                </span>
              )}
            </h1>
            <p className="font-serif text-white/82 leading-[1.5] mb-2"
              style={{ fontSize: 'clamp(1.25rem, 2.6vw, 1.75rem)', maxWidth: '620px' }}>
              {tH('tagline')}
            </p>
            <p className="text-[.78rem] text-white/30 tracking-[.05em] mb-12 leading-[1.7]">
              {tH('sub')}
            </p>
            <div className="flex gap-4 flex-wrap">
              <Link href="/contact"
                className="inline-block px-8 py-3 bg-[var(--color-gold)] text-white font-semibold rounded-[6px]
                  hover:bg-[var(--color-gold-light)] transition-all hover:-translate-y-px shadow-[0_4px_14px_rgba(184,131,10,.3)]">
                {tH('cta')}
              </Link>
              <Link href="/about"
                className="inline-block px-8 py-3 border border-white/40 text-white font-semibold rounded-[6px]
                  hover:bg-white/10 hover:border-white/80 transition-all">
                {tH('learn')}
              </Link>
            </div>
          </HeroParallax>
        </div>
      </section>

      {/* ── Trust bar ─────────────────────────────────── */}
      <div className="bg-white border-b border-[var(--color-border)]">
        <div className="max-w-[1140px] mx-auto px-8 grid grid-cols-2 md:grid-cols-4">
          {[
            { num: tTr('years'), label: tTr('yearsLabel'), counter: true },
            { num: locale === 'zh' ? '最高院\n司法部' : 'SPC &\nMoJ', label: tTr('spcDesc'), counter: false },
            { num: tTr('areas'), label: tTr('areasLabel'), counter: true },
            { num: tTr('students'), label: tTr('studentsLabel'), counter: true },
          ].map((item, i) => (
            <AnimateIn key={i} delay={(i + 1) as 1|2|3|4}>
              <div className={`py-8 px-5 text-center ${i < 3 ? 'border-r border-[var(--color-border)]' : ''}`}>
                <span className="block font-serif text-[2.2rem] font-bold text-[var(--color-text)] leading-none mb-1 whitespace-pre-line">
                  {item.num}
                </span>
                <span className="block text-[.78rem] text-[var(--color-text-muted)] leading-[1.5]">{item.label}</span>
              </div>
            </AnimateIn>
          ))}
        </div>
      </div>

      {/* ── Value proposition ─────────────────────────── */}
      <section className="py-24 px-8 bg-white">
        <div className="max-w-[1140px] mx-auto grid md:grid-cols-2 gap-20 items-start">
          <AnimateIn direction="left">
            <span className="block text-[.66rem] font-semibold tracking-[.14em] uppercase text-[var(--color-text-muted)] mb-2">
              {tV('sectionLabel')}
            </span>
            <h2 className="font-serif text-[var(--color-text)] mb-5">{tV('headline')}</h2>
            <div className="w-7 h-px bg-[var(--color-border-dk)] mb-6" />
            <p className="text-[var(--color-text-mid)] leading-[1.9] mb-4">{tV('body1')}</p>
            <p className="text-[var(--color-text-mid)] leading-[1.9] mb-8">{tV('body2')}</p>
            <Link href="/about"
              className="inline-block border border-[var(--color-blue)] text-[var(--color-blue)] font-semibold px-6 py-3 rounded-[6px]
                hover:bg-[var(--color-blue)] hover:text-white transition-all">
              {tV('cta')}
            </Link>
          </AnimateIn>
          <AnimateIn direction="right">
            <div className="bg-[var(--color-bg)] border border-[var(--color-border)] rounded-[10px] p-9">
              <h3 className="font-serif text-[1rem] text-[var(--color-text)] mb-5">{tV('outcomesTitle')}</h3>
              <ul className="space-y-3">
                {(tV.raw('outcomes') as string[]).map((o, i) => (
                  <li key={i} className="flex gap-3 text-[.95rem] text-[var(--color-text-mid)] py-3 border-b border-[var(--color-border)] last:border-0">
                    <span className="text-[var(--color-blue)] font-bold flex-shrink-0">—</span>
                    {o}
                  </li>
                ))}
              </ul>
            </div>
          </AnimateIn>
        </div>
      </section>

      {/* ── Practice areas (dark section) ─────────────── */}
      <section className="py-24 px-8 bg-[var(--color-navy-dark)]">
        <div className="max-w-[1140px] mx-auto">
          <AnimateIn>
            <div className="text-center mb-12">
              <span className="block text-[.66rem] font-semibold tracking-[.14em] uppercase text-white/38 mb-2">
                {tP('sectionLabel')}
              </span>
              <h2 className="font-serif text-white">{tP('headline')}</h2>
              <div className="w-7 h-px bg-white/20 mx-auto mt-5" />
            </div>
          </AnimateIn>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {practiceAreas.map((area, i) => (
              <AnimateIn key={area.id} delay={((i % 5) + 1) as 1|2|3|4|5}>
                <Link href={`/practice#${area.id}`}
                  className="block bg-white/5 border border-white/9 rounded-[10px] p-8 hover:bg-white/10 hover:border-white/18
                    hover:-translate-y-[3px] transition-all duration-200 group">
                  <div className="text-[.66rem] font-semibold tracking-[.1em] uppercase text-white/30 mb-2">
                    {String(i + 1).padStart(2, '0')}
                  </div>
                  {area.badge && (
                    <div className="text-[.66rem] font-semibold text-white/30 mb-2">{area.badge}</div>
                  )}
                  <h3 className="font-serif text-[1.05rem] font-bold text-white leading-[1.35] mb-3">{area.title}</h3>
                  <p className="text-[.9rem] text-white/48 leading-[1.7] flex-1">{area.desc}</p>
                  <div className="text-[.78rem] text-[var(--color-gold-light)] font-semibold mt-4 group-hover:translate-x-1 transition-transform">
                    {tP('learnMore')}
                  </div>
                </Link>
              </AnimateIn>
            ))}
          </div>
        </div>
      </section>

      {/* ── Attorney teaser ───────────────────────────── */}
      <section className="py-24 px-8 bg-white">
        <div className="max-w-[1140px] mx-auto grid md:grid-cols-[1fr_1.8fr] gap-16 items-start">
          <AnimateIn direction="left">
            <div className="aspect-[3/4] bg-gradient-to-br from-[var(--color-navy-mid)] to-[var(--color-navy-dark)] rounded-[10px] overflow-hidden relative">
              <Image src="/img/headshot-main.jpeg" alt="武婕律师 · Wu Jie" fill className="object-cover object-top" />
            </div>
          </AnimateIn>
          <AnimateIn direction="right">
            <span className="block text-[.66rem] font-semibold tracking-[.14em] uppercase text-[var(--color-text-muted)] mb-2">
              {tTe('sectionLabel')}
            </span>
            <h2 className="font-serif text-[var(--color-text)] mb-5">{tTe('headline')}</h2>
            <div className="w-7 h-px bg-[var(--color-border-dk)] mb-6" />
            <p className="text-[var(--color-text-mid)] leading-[1.95] mb-6">{tTe('body1')}</p>
            <blockquote className="bg-[var(--color-bg)] p-5 rounded-[6px] mb-6">
              <span className="font-serif text-[1.05rem] text-[var(--color-text)] leading-[1.65] italic block">
                "{tTe('quote')}"
              </span>
              <cite className="block text-[.76rem] text-[var(--color-text-muted)] not-italic mt-2">
                —— {tTe('quoteSource')}
              </cite>
            </blockquote>
            <p className="text-[.88rem] text-[var(--color-text-muted)] italic mb-8">{tTe('credentials')}</p>
            <Link href="/about"
              className="inline-block border border-[var(--color-blue)] text-[var(--color-blue)] font-semibold px-6 py-3 rounded-[6px]
                hover:bg-[var(--color-blue)] hover:text-white transition-all">
              {tTe('cta')}
            </Link>
          </AnimateIn>
        </div>
      </section>

      {/* ── Quote block ───────────────────────────────── */}
      <div className="py-20 px-8 bg-[var(--color-navy-dark)] text-center relative overflow-hidden">
        <div className="absolute top-[-3rem] left-8 text-[18rem] font-serif text-white/2 leading-none pointer-events-none select-none">"</div>
        <AnimateIn>
          <p className="font-serif text-white relative max-w-[760px] mx-auto mb-4 leading-[1.65]"
            style={{ fontSize: 'clamp(1.25rem, 2.8vw, 1.9rem)' }}>
            {tQ('text')}{' '}
            <em className="not-italic text-white/70">{tQ('emphasis')}</em>
          </p>
          <cite className="text-[.78rem] text-white/35 tracking-[.1em]">—— {tQ('attr')}</cite>
        </AnimateIn>
      </div>

      {/* ── Latest content preview ────────────────────── */}
      <section className="py-24 px-8 bg-[var(--color-bg)]">
        <div className="max-w-[1140px] mx-auto">
          <div className="flex items-end justify-between mb-10 flex-wrap gap-4">
            <div>
              <span className="block text-[.66rem] font-semibold tracking-[.14em] uppercase text-[var(--color-text-muted)] mb-1">
                {tL('sectionLabel')}
              </span>
              <h2 className="font-serif text-[var(--color-text)]">{tL('headline')}</h2>
            </div>
            <div className="flex gap-3">
              <Link href="/publications"
                className="text-[.82rem] font-semibold border border-[var(--color-blue)] text-[var(--color-blue)] px-4 py-2 rounded-[6px]
                  hover:bg-[var(--color-blue)] hover:text-white transition-all">
                {tL('allPublications')}
              </Link>
              <Link href="/videos"
                className="text-[.82rem] font-semibold border border-[var(--color-blue)] text-[var(--color-blue)] px-4 py-2 rounded-[6px]
                  hover:bg-[var(--color-blue)] hover:text-white transition-all">
                {tL('allVideos')}
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {recentArticles.length > 0 ? recentArticles.map((a, i) => (
              <AnimateIn key={a.slug} delay={(i + 1) as 1|2}>
                <Link href={`/publications`}
                  className="block bg-white border border-[var(--color-border)] rounded-[10px] p-7 hover:shadow-[var(--shadow)] hover:-translate-y-0.5 transition-all">
                  <span className="block text-[.66rem] font-bold tracking-[.12em] uppercase text-[var(--color-blue)] mb-2">著作文章</span>
                  <h3 className="font-serif text-[1rem] font-bold text-[var(--color-text)] leading-[1.45] mb-2">{a.title}</h3>
                  <p className="text-[.76rem] text-[var(--color-text-muted)]">{a.date}</p>
                  <span className="block text-[.8rem] text-[var(--color-blue)] font-semibold mt-4">阅读全文 →</span>
                </Link>
              </AnimateIn>
            )) : [0, 1].map(i => (
              <AnimateIn key={i} delay={(i + 1) as 1|2}>
                <Link href="/publications"
                  className="block bg-white border border-[var(--color-border)] rounded-[10px] p-7 hover:shadow-[var(--shadow)] hover:-translate-y-0.5 transition-all">
                  <span className="block text-[.66rem] font-bold tracking-[.12em] uppercase text-[var(--color-blue)] mb-2">著作文章</span>
                  <h3 className="font-serif text-[1rem] font-bold text-[var(--color-text)] leading-[1.45] mb-2">
                    {i === 0 ? '《一本书讲透数据资产入表》' : '《生成式人工智能数据应用合规指南》'}
                  </h3>
                  <p className="text-[.76rem] text-[var(--color-text-muted)]">{i === 0 ? '机械工业出版社 · 2023' : '工信部 · 2024'}</p>
                  <span className="block text-[.8rem] text-[var(--color-blue)] font-semibold mt-4">了解更多 →</span>
                </Link>
              </AnimateIn>
            ))}
            {recentVideos.length > 0 ? recentVideos.map((v, i) => (
              <AnimateIn key={v.id} delay={(i + 3) as 3|4}>
                <a href={v.url} target="_blank" rel="noopener noreferrer"
                  className="block bg-white border border-[var(--color-border)] rounded-[10px] p-7 hover:shadow-[var(--shadow)] hover:-translate-y-0.5 transition-all">
                  <span className="block text-[.66rem] font-bold tracking-[.12em] uppercase text-[var(--color-blue)] mb-2">热点资讯 · 视频号</span>
                  <h3 className="font-serif text-[1rem] font-bold text-[var(--color-text)] leading-[1.45] mb-2">{v.title}</h3>
                  <p className="text-[.76rem] text-[var(--color-text-muted)]">{v.date}</p>
                  <span className="block text-[.8rem] text-[var(--color-blue)] font-semibold mt-4">观看视频 →</span>
                </a>
              </AnimateIn>
            )) : [0, 1].map(i => (
              <AnimateIn key={`v${i}`} delay={(i + 3) as 3|4}>
                <Link href="/videos"
                  className="block bg-white border border-[var(--color-border)] rounded-[10px] p-7 hover:shadow-[var(--shadow)] hover:-translate-y-0.5 transition-all">
                  <span className="block text-[.66rem] font-bold tracking-[.12em] uppercase text-[var(--color-blue)] mb-2">热点资讯 · 视频号</span>
                  <h3 className="font-serif text-[1rem] font-bold text-[var(--color-text)] leading-[1.45] mb-2">
                    {i === 0 ? '以房养老骗局揭秘：老人的房子怎么没了？' : '被刑事拘留后，你有哪些权利？'}
                  </h3>
                  <span className="block text-[.8rem] text-[var(--color-blue)] font-semibold mt-4">观看视频 →</span>
                </Link>
              </AnimateIn>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────── */}
      <AnimateIn>
        <section className="py-24 px-8 bg-[var(--color-navy-dark)] text-center">
          <h2 className="font-serif text-white mb-3">{tC('headline')}</h2>
          <p className="text-white/65 max-w-[540px] mx-auto mb-9 text-[1.02rem] leading-[1.8]">{tC('body')}</p>
          <div className="flex gap-4 justify-center flex-wrap">
            <Link href="/contact"
              className="inline-block bg-[var(--color-gold)] text-white font-semibold px-8 py-3 rounded-[6px]
                hover:bg-[var(--color-gold-light)] transition-all hover:-translate-y-px">
              {tC('primary')}
            </Link>
            <Link href="/qa"
              className="inline-block border border-white/40 text-white font-semibold px-8 py-3 rounded-[6px]
                hover:bg-white/10 hover:border-white/80 transition-all">
              {tC('secondary')}
            </Link>
          </div>
        </section>
      </AnimateIn>
    </>
  )
}
