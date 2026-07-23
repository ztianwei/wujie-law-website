import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { Link } from '@/lib/i18n/navigation'
import { getPublishedQAs } from '@/lib/content'
import QaForm from '@/components/QaForm'

export async function generateMetadata() {
  const t = await getTranslations('qa')
  return { title: `${t('pageTitle')} — 武婕律师` }
}

const sampleQAs = [
  {
    question: '家人刚被刑事拘留，我现在最重要的事情是什么？',
    answer: '刑事拘留后的最初72小时是最关键的窗口期。第一，尽快委托律师——律师有权在48小时内申请会见，能够第一时间了解当事人的状况，告知权利，避免在没有法律支持的情况下做出对自己不利的陈述。第二，配合但不要超范围陈述。第三，保留所有相关材料，包括聊天记录、合同、证人联系方式等。时间就是辩护空间，请尽快联系我。',
    date: '2025年3月',
    from: '一位家属',
  },
  {
    question: '死刑案件一审已经判决，二审还有机会改判吗？',
    answer: '有机会。在中国的刑事司法体系中，死刑案件在二审维持原判后，还需要经过最高人民法院的死刑复核程序，才能最终执行。这是一个非常重要、也往往被忽视的救济途径。在二审阶段，辩护律师可以就事实认定错误、量刑畸重、程序违法、证据瑕疵等问题提出辩护意见，争取法院改判或发回重审。即便二审维持，死刑复核阶段同样是律师可以介入的重要节点。建议尽快联系。',
    date: '2024年12月',
    from: '一位家属',
  },
  {
    question: '当事人已经认罪了，律师还能做什么？',
    answer: '能做的事情很多。认罪并不等于放弃辩护，更不等于放弃所有权利。首先，律师需要评估认罪的过程是否合法——如果供述是在疲劳审讯、威胁诱骗等非法情况下取得的，可以申请排除。其次，即便认定有罪，仍然可以在量刑上大做文章：罪名是否准确？从宽情节是否被充分考量？是否存在共同犯罪中的从犯情节？认罪是程序上的一个节点，不是辩护的终点。',
    date: '2024年10月',
    from: '一位家属',
  },
]

export default async function QaPage() {
  const t = useTranslations('qa')
  const published = await getPublishedQAs()
  const qas = published.length > 0 ? published.map(q => ({
    question: q.question, answer: q.answer, date: q.date, from: q.from
  })) : sampleQAs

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
        <div className="max-w-[1140px] mx-auto grid lg:grid-cols-[1fr_370px] gap-14 items-start">

          {/* Q&A list */}
          <div>
            <div className="bg-[var(--color-gold-pale)] border border-[rgba(184,131,10,.3)] rounded-[6px] px-5 py-4 mb-8 text-[.9rem] text-[var(--color-text-mid)] leading-[1.75]">
              {t('disclaimer')}{' '}
              <Link href="/contact" className="text-[var(--color-text)] font-bold underline">{t('disclaimerLink')}</Link>。
            </div>

            <div className="space-y-5">
              {qas.map((qa, i) => (
                <div key={i} className="bg-white border border-[var(--color-border)] rounded-[10px] overflow-hidden shadow-[var(--shadow-sm)]">
                  <div className="bg-[var(--color-bg)] border-b border-[var(--color-border)] px-6 py-5 flex gap-4">
                    <span className="w-[30px] h-[30px] bg-[var(--color-text)] text-white rounded-full flex items-center justify-center text-[.72rem] font-bold flex-shrink-0 mt-0.5">
                      {t('qBadge')}
                    </span>
                    <div>
                      <p className="font-serif text-[1.05rem] font-bold text-[var(--color-text)] leading-[1.45]">{qa.question}</p>
                      {qa.from && <p className="text-[.72rem] text-[var(--color-text-muted)] mt-1">来自：{qa.from} · {qa.date}</p>}
                    </div>
                  </div>
                  <div className="px-6 py-5 flex gap-4">
                    <span className="w-[30px] h-[30px] bg-[var(--color-blue)] text-white rounded-full flex items-center justify-center text-[.72rem] font-bold flex-shrink-0 mt-0.5">
                      {t('aBadge')}
                    </span>
                    <div className="text-[.95rem] text-[var(--color-text-mid)] leading-[1.9] space-y-3">
                      {qa.answer.split('\n').filter(Boolean).map((p, pi) => <p key={pi}>{p}</p>)}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {published.length === 0 && (
              <p className="mt-6 text-[.82rem] text-[var(--color-text-muted)] px-4 py-3 bg-[var(--color-bg)] border border-[var(--color-border)] rounded-[6px]">
                {t('addNote')}
              </p>
            )}
          </div>

          {/* Form */}
          <QaForm />
        </div>
      </section>
    </>
  )
}
