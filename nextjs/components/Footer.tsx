import { useTranslations } from 'next-intl'
import { Link } from '@/lib/i18n/navigation'
import Image from 'next/image'

export default function Footer() {
  const t = useTranslations('footer')

  return (
    <footer className="bg-[var(--color-navy-dark)] border-t border-white/6 pt-14 pb-8 px-8 mt-auto">
      <div className="max-w-[1140px] mx-auto">
        {/* Columns */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-10">
          {/* Brand */}
          <div className="md:col-span-1">
            <Link href="/" className="flex flex-col gap-[3px] mb-3">
              <span className="font-serif text-[1.12rem] font-bold text-white tracking-[.04em]">武婕律师</span>
            </Link>
            <p className="text-[.84rem] text-white/35 leading-[1.75] max-w-[240px]">{t('tagline')}</p>
          </div>

          {/* About links */}
          <div>
            <h4 className="text-[.66rem] font-bold tracking-[.14em] uppercase text-white/38 mb-4">{t('colAbout')}</h4>
            <ul className="space-y-[.45rem]">
              {(['intro','education','roles','fields','experience','philosophy'] as const).map(k => (
                <li key={k}><Link href={`/about#${k}`} className="text-[.86rem] text-white/52 hover:text-white transition-colors">{t(`links.${k}`)}</Link></li>
              ))}
            </ul>
          </div>

          {/* Practice links */}
          <div>
            <h4 className="text-[.66rem] font-bold tracking-[.14em] uppercase text-white/38 mb-4">{t('colPractice')}</h4>
            <ul className="space-y-[.45rem]">
              {(['capital','civil','acquittal','corruption','commutation'] as const).map(k => (
                <li key={k}><Link href={`/practice#${k}`} className="text-[.86rem] text-white/52 hover:text-white transition-colors">{t(`links.${k}`)}</Link></li>
              ))}
            </ul>
          </div>

          {/* More links */}
          <div>
            <h4 className="text-[.66rem] font-bold tracking-[.14em] uppercase text-white/38 mb-4">{t('colMore')}</h4>
            <ul className="space-y-[.45rem]">
              {(['publications','videos','qa','contact'] as const).map(k => (
                <li key={k}><Link href={`/${k === 'publications' ? 'publications' : k === 'videos' ? 'videos' : k === 'qa' ? 'qa' : 'contact'}`} className="text-[.86rem] text-white/52 hover:text-white transition-colors">{t(`links.${k}`)}</Link></li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-5 border-t border-white/6 flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <p className="text-[.72rem] text-white/26 leading-[1.65] max-w-[660px]">{t('disclaimer')}</p>
          <div className="flex-shrink-0 text-[.72rem] text-white/26 space-y-1 text-right">
            <p>{t('copyright')}</p>
            {/* ICP 备案 */}
            <p>
              <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer"
                 className="hover:text-white/50 transition-colors">
                {t('icp')}
              </a>
            </p>
            {/* 公安备案 with national emblem */}
            <p className="flex items-center gap-1 justify-end">
              <Image src="/img/beian-icon.svg" alt="公安备案" width={16} height={16} className="opacity-70" />
              <a href={t('beianUrl')} target="_blank" rel="noopener noreferrer"
                 className="hover:text-white/50 transition-colors">
                {t('beian')}
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
