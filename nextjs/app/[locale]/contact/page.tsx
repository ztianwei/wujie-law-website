import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import Image from 'next/image'
import { Link } from '@/lib/i18n/navigation'
import ConsultForm from '@/components/ConsultForm'

export async function generateMetadata() {
  const t = await getTranslations('contact')
  return { title: `${t('pageTitle')} — 武婕律师` }
}

export default function ContactPage() {
  const t = useTranslations('contact')

  const details = [
    { icon: '电话', label: t('phoneLabel'), value: t('phone'), sub: t('phoneHours'), href: `tel:${t('phone').replace(/-/g,'')}` },
    { icon: '邮件', label: t('emailLabel'), value: t('email'), sub: t('emailNote'), href: `mailto:${t('email')}` },
    { icon: '地址', label: t('addressLabel'), value: t('address'), sub: t('mapLink'), href: t('mapUrl') },
    { icon: '时间', label: t('hoursLabel'), value: t('hours'), sub: t('hoursNote'), href: undefined },
  ]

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
        <div className="max-w-[1140px] mx-auto grid md:grid-cols-[1fr_1.3fr] gap-16 items-start">

          {/* Contact info */}
          <div>
            <div className="bg-[var(--color-navy-dark)] rounded-[10px] p-9 mb-5">
              <h2 className="font-serif text-white text-[1.4rem] mb-5">{t('infoTitle')}</h2>
              <div className="bg-[rgba(26,86,219,.18)] border border-[rgba(26,86,219,.3)] rounded-[6px] px-5 py-4 mb-6 text-[.9rem] text-white/78 leading-[1.75]">
                {t('urgency')}
              </div>
              {details.map((d, i) => (
                <div key={i} className={`flex gap-4 py-4 ${i < details.length - 1 ? 'border-b border-white/7' : ''}`}>
                  <div className="w-[44px] h-[44px] flex-shrink-0 bg-white/8 rounded-[6px] flex items-center justify-center text-[.66rem] font-bold text-white/50 tracking-[.05em]">
                    {d.icon}
                  </div>
                  <div>
                    <span className="block text-[.64rem] font-bold tracking-[.1em] uppercase text-white/38 mb-1">{d.label}</span>
                    <span className="block text-[.92rem] text-white/80 whitespace-pre-line">{d.value}</span>
                    {d.href && d.icon !== '地址' ? (
                      <a href={d.href} className="block text-[.74rem] text-white/38 mt-0.5 hover:text-white/55">{d.sub}</a>
                    ) : d.href ? (
                      <a href={d.href} target="_blank" rel="noopener noreferrer" className="block text-[.74rem] text-white/45 mt-1 hover:text-white/65">{d.sub}</a>
                    ) : (
                      <span className="block text-[.74rem] text-white/38 mt-0.5">{d.sub}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Photo */}
            <Image src="/img/office-desk.jpeg" alt="武婕律师 · Wu Jie at work"
              width={500} height={320} className="w-full rounded-[10px] object-cover mb-4" />

            {/* Credentials */}
            <div className="bg-[var(--color-bg)] border border-[var(--color-border)] rounded-[6px] px-5 py-4">
              <p className="text-[.7rem] font-bold tracking-[.1em] uppercase text-[var(--color-blue)] mb-2">{t('credTitle')}</p>
              <p className="text-[.84rem] text-[var(--color-text-muted)] leading-[1.75] whitespace-pre-line">{t('cred')}</p>
            </div>
          </div>

          {/* Form */}
          <div className="bg-white border border-[var(--color-border)] rounded-[10px] p-9 shadow-[var(--shadow)]">
            <h2 className="font-serif text-[var(--color-text)] text-[1.4rem] mb-1">{t('formTitle')}</h2>
            <p className="text-[.86rem] text-[var(--color-text-muted)] leading-[1.7] mb-6">{t('formNote')}</p>
            <ConsultForm />
          </div>

        </div>
      </section>

      {/* Trust strip */}
      <div className="bg-[var(--color-bg)] border-t border-[var(--color-border)] px-8 py-10">
        <div className="max-w-[1140px] mx-auto grid grid-cols-3 gap-8 text-center">
          {(t.raw('trustStats') as Array<{num:string;label:string}>).map((s, i) => (
            <div key={i}>
              <div className="font-serif text-[1.6rem] font-bold text-[var(--color-blue)] mb-1">{s.num}</div>
              <div className="text-[.82rem] font-bold text-[var(--color-text)] mb-0.5">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
