/* 首页：满屏一屏式 Hero（自 site-v2 home_page 移植） */
import { setRequestLocale, getTranslations } from 'next-intl/server';
import Header from '@/components/Header';
import FloatCta from '@/components/FloatCta';
import { readCol, type SectionEntry } from '@/lib/storage';
import { renderInline } from '@/lib/sections';

/* 业务领域一行改为运行时读 sections（后台可编辑）。
 * 与 about 页同因：readCol 的 no-store fetch 与 ISR 不兼容，直接走动态渲染。 */
export const dynamic = 'force-dynamic';

/* 后台没配或读取失败时回落 messages 里的原文案，首屏永远有内容 */
async function homeSub(locale: string, fallback: string) {
  try {
    const html = renderInline(await readCol<SectionEntry>('sections'), 'home', 'tags', locale);
    return html || fallback;
  } catch {
    return fallback;
  }
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const sub = await homeSub(locale, t.raw('home.sub'));

  return (
    <main className="home">
      <Header variant="home" />

      <div className="home-mast">
        <h1
          className="home-name"
          aria-label={t('home.nameAria')}
          dangerouslySetInnerHTML={{ __html: t.raw('home.nameChars') }}
        />
        <p className="home-sub anim d1" dangerouslySetInnerHTML={{ __html: sub }} />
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
        <p className="home-foot-meta anim d3" dangerouslySetInnerHTML={{ __html: t.raw('home.footMeta') }} />
      </div>

      {/* 预约按钮与内页一致：悬浮固定右下角 */}
      <FloatCta />
    </main>
  );
}
