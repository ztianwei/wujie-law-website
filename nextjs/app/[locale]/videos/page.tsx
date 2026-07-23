import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { Link } from '@/lib/i18n/navigation'
import { getVideos } from '@/lib/content'

export async function generateMetadata() {
  const t = await getTranslations('videos')
  return { title: `${t('pageTitle')} — 武婕律师` }
}

const fallbackVideos = [
  { id:'1', title:'以房养老骗局揭秘：老人的房子怎么没了？', date:'2024年11月', url:'#', series:'经典案例' },
  { id:'2', title:'被刑事拘留后，你有哪些权利？', date:'2025年1月', url:'#', series:'法律知识' },
  { id:'3', title:'死刑复核程序是什么？律师还能做什么？', date:'2024年12月', url:'#', series:'刑事辩护' },
  { id:'4', title:'什么是非法证据排除？供述可以不被采信吗？', date:'2024年10月', url:'#', series:'刑事辩护' },
  { id:'5', title:'取保候审：什么情况下能申请？怎么申请？', date:'2024年8月', url:'#', series:'法律知识' },
  { id:'6', title:'案件已生效，还有机会吗？刑事申诉与再审详解', date:'2024年6月', url:'#', series:'刑事辩护' },
]

export default async function VideosPage() {
  const t = useTranslations('videos')
  const raw = await getVideos()
  const videos = raw.length > 0 ? raw : fallbackVideos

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

      <section className="py-16 px-8 bg-white">
        <div className="max-w-[1140px] mx-auto">
          <div className="bg-[var(--color-navy-light)] border border-[rgba(26,86,219,.2)] rounded-[6px] px-5 py-4 text-[.88rem] text-[var(--color-text-mid)] mb-10">
            {t('wechatNotice')}
          </div>

          <div className="mb-8">
            <span className="block text-[.66rem] font-semibold tracking-[.14em] uppercase text-[var(--color-text-muted)] mb-1">{t('sectionLabel')}</span>
            <h2 className="font-serif text-[var(--color-text)]">{t('headline')}</h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {videos.map(v => (
              <a key={v.id} href={v.url} target="_blank" rel="noopener noreferrer"
                className="block bg-white border border-[var(--color-border)] rounded-[10px] overflow-hidden hover:shadow-[var(--shadow-lg)] hover:-translate-y-[3px] transition-all">
                {/* Thumbnail */}
                <div className="aspect-video bg-gradient-to-br from-[var(--color-navy-mid)] to-[var(--color-navy-dark)] flex items-center justify-center relative">
                  <span className="text-[.9rem] text-white/42 text-center px-4 leading-[1.55] z-10 relative">{v.title}</span>
                  <div className="absolute w-[50px] h-[50px] bg-[rgba(184,131,10,.88)] rounded-full flex items-center justify-center video-play" />
                </div>
                {/* Body */}
                <div className="p-5">
                  <span className="block text-[.62rem] font-bold tracking-[.1em] uppercase text-[var(--color-blue)] mb-2">微信视频号</span>
                  <h3 className="font-serif text-[.95rem] font-bold text-[var(--color-text)] leading-[1.45] mb-3">{v.title}</h3>
                  <div className="flex items-center justify-between pt-3 border-t border-[var(--color-border)]">
                    <span className="text-[.72rem] text-[var(--color-text-muted)]">{v.date}</span>
                    <span className="text-[.78rem] text-[var(--color-blue)] font-semibold">{t('watchLabel')}</span>
                  </div>
                </div>
              </a>
            ))}
          </div>

          {raw.length === 0 && (
            <p className="mt-6 text-[.82rem] text-[var(--color-text-muted)] px-4 py-3 bg-[var(--color-bg)] border border-[var(--color-border)] rounded-[6px]">
              {t('addNote')}
            </p>
          )}
        </div>
      </section>
    </>
  )
}
