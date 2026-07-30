/* 首页：满屏一屏式 Hero（自 site-v2 home_page 移植） */
import { setRequestLocale, getTranslations } from 'next-intl/server';
import Header from '@/components/Header';
import FloatCta from '@/components/FloatCta';

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  return (
    <main className="home">
      <Header variant="home" />

      <div className="home-mast">
        <h1
          className="home-name"
          aria-label={t('home.nameAria')}
          dangerouslySetInnerHTML={{ __html: t.raw('home.nameChars') }}
        />
        <p className="home-sub anim d1" dangerouslySetInnerHTML={{ __html: t.raw('home.sub') }} />
      </div>

      {/* 座右铭独立于名字区，绝对定位在页面下 1/4 处；data-text 供悬停高亮层复制文本 */}
      <p className="home-motto anim d2" data-text={t('home.motto')}>{t('home.motto')}</p>

      <figure className="home-photo">
        {/* 抠图人像走 <img> 保持 v2 的加载与视差行为一致 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/wujie-hero-cut.png" alt={t('home.altPortrait')} fetchPriority="high" />
      </figure>

      <div className="home-foot">
        <p className="home-foot-side anim d3">{t('home.footLeft')}</p>
      </div>

      {/* 预约按钮与内页一致：悬浮固定右下角 */}
      <FloatCta />
    </main>
  );
}
