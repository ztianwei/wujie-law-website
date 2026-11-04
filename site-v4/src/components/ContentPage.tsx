/* 内页外壳（自 site-v2 content_page 移植）：
 * 居中品牌导航 + 页头标题 + 内容片段 + 页脚 + 悬浮 CTA。
 * 内容片段默认来自 src/content/pages.ts（构建时打包的双语 HTML，源自 v2 生成器导出），
 * 动态板块（视频/文章/问答）由 site-effects 在客户端从 /api/* 重建。
 * EDITABLE 内的页面改为运行时读 sections 集合渲染（后台可编辑），
 * 读取失败或数据为空时回落静态快照，保证前台永远有内容。 */
import { PAGE_HTML, PAGE_TITLES } from '@/content/pages';
import { readCol, type SectionEntry } from '@/lib/storage';
import { renderSections } from '@/lib/sections';
import Header from './Header';
import Footer from './Footer';
import FloatCta from './FloatCta';

/* 后台可编辑的内页 slug：整页由 sections 渲染（有数据时替换静态快照） */
const EDITABLE = new Set(['about']);
/* 在静态快照前面追加 sections 的内页（如主要业绩页顶部的「常年法律顾问客户」） */
const PREPEND = new Set(['practice']);

export default async function ContentPage({ locale, slug }: { locale: string; slug: string }) {
  /* 某语言的静态快照缺失时回落中文，宁可语言不一致也不让页面崩 */
  const title = PAGE_TITLES[slug][locale] ?? PAGE_TITLES[slug].zh;
  let html = PAGE_HTML[slug][locale] ?? PAGE_HTML[slug].zh;
  if (EDITABLE.has(slug)) {
    try {
      const rendered = renderSections(await readCol<SectionEntry>('sections'), slug, locale);
      if (rendered) html = rendered;
    } catch { /* 读取失败：保留静态快照 */ }
  }
  if (PREPEND.has(slug)) {
    try {
      const rendered = renderSections(
        await readCol<SectionEntry>('sections'), slug, locale, 'container wide page-intro',
      );
      if (rendered) html = rendered + html;
    } catch { /* 读取失败：只显示静态快照 */ }
  }
  return (
    <>
      <Header variant="page" />
      <div className="page-head">
        <h1 className="page-title" dangerouslySetInnerHTML={{ __html: title }} />
        <div className="page-rule"></div>
      </div>
      <div dangerouslySetInnerHTML={{ __html: html }} />
      <Footer />
      <FloatCta />
    </>
  );
}

export function contentPageTitle(locale: string, slug: string, suffix: string) {
  return `${(PAGE_TITLES[slug][locale] ?? PAGE_TITLES[slug].zh).replace(/&amp;/g, '&')} — ${suffix}`;
}
