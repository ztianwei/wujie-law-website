/* 内页外壳（自 site-v2 content_page 移植）：
 * 居中品牌导航 + 页头标题 + 内容片段 + 页脚 + 悬浮 CTA。
 * 内容片段来自 src/content/pages.ts（构建时打包的双语 HTML，源自 v2 生成器导出），
 * 动态板块（视频/文章/问答）由 site-effects 在客户端从 /api/* 重建。 */
import { PAGE_HTML, PAGE_TITLES } from '@/content/pages';
import Header from './Header';
import Footer from './Footer';
import FloatCta from './FloatCta';

export default function ContentPage({ locale, slug }: { locale: string; slug: string }) {
  const title = PAGE_TITLES[slug][locale];
  const html = PAGE_HTML[slug][locale];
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
  return `${PAGE_TITLES[slug][locale].replace(/&amp;/g, '&')} — ${suffix}`;
}
