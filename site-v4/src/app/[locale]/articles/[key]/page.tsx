import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { readCol, type ArticleEntry } from '@/lib/storage';
import { htmlToText } from '@/lib/article-html';
import { PAGE_TITLES } from '@/content/pages';
import { Link } from '@/i18n/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FloatCta from '@/components/FloatCta';
import { ArrowIcon } from '@/components/Icons';

/* 文章详情页：正文来自后台富文本编辑器（已在服务端消毒）。
 * 与 about 页同理不能用 ISR（readCol 带 no-store），直接动态渲染。 */
export const dynamic = 'force-dynamic';

type Params = Promise<{ locale: string; key: string }>;

const L = {
  back: { zh: '返回文章列表', en: 'Back to articles', ja: '記事一覧へ戻る' },
  source: { zh: '原文', en: 'Source', ja: '原文' },
} as const;
const pick = (m: Record<string, string>, locale: string) => m[locale] ?? m.zh;

/* 取本语言字段，缺失回落中文（与列表页「有英文才展示」规则相对应：
 * 列表只把 title 已翻译的文章放进英文版，正文允许暂未翻译时先看中文） */
function field(a: ArticleEntry, base: 'title' | 'subtitle' | 'content' | 'tag', locale: string) {
  const v = locale === 'zh' ? a[base] : (a[`${base}_${locale}` as keyof ArticleEntry] as string | undefined);
  /* 副标题是装饰性文案，不做中文兜底：英文版没填就不显示 */
  if (base === 'subtitle') return (v && String(v).trim()) || '';
  return (v && String(v).trim()) || a[base] || '';
}

async function load(key: string) {
  const items = await readCol<ArticleEntry>('articles').catch(() => [] as ArticleEntry[]);
  const a = items.find((x) => x.key === key);
  /* 没有任何正文的条目不存在详情页（列表会直接外链） */
  return a && (a.content || a.content_en || a.content_ja) ? a : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, key } = await params;
  const a = await load(key);
  const t = await getTranslations({ locale, namespace: 'meta' });
  if (!a) return { title: t('titleSuffix') };
  return {
    title: `${field(a, 'title', locale)} — ${t('titleSuffix')}`,
    description: field(a, 'subtitle', locale) || htmlToText(field(a, 'content', locale)),
  };
}

export default async function ArticlePage({ params }: { params: Params }) {
  const { locale, key } = await params;
  setRequestLocale(locale);
  const a = await load(key);
  if (!a) notFound();

  const title = field(a, 'title', locale);
  const subtitle = field(a, 'subtitle', locale);
  const tag = field(a, 'tag', locale);
  const html = field(a, 'content', locale);
  const meta = [tag, locale === 'zh' ? a.source : '', a.date].filter(Boolean);
  const listTitle = PAGE_TITLES.articles[locale] ?? PAGE_TITLES.articles.zh;

  return (
    <>
      <Header variant="page" />
      <div className="page-head article-head">
        <p className="page-label" dangerouslySetInnerHTML={{ __html: listTitle }} />
        <h1 className="page-title article-title">{title}</h1>
        {subtitle && <p className="article-subtitle">{subtitle}</p>}
        <div className="page-rule"></div>
      </div>
      <div className="container">
        {meta.length > 0 && (
          <p className="article-meta">
            {meta.map((m, i) => (
              <span key={i}>
                {i > 0 && <span className="sep">·</span>}
                <span className={i === 0 && tag ? 'tag' : undefined}>{m}</span>
              </span>
            ))}
          </p>
        )}
        <article className="article-body" dangerouslySetInnerHTML={{ __html: html }} />
        <div className="article-foot">
          <Link href="/articles" className="back"><ArrowIcon /> {pick(L.back, locale)}</Link>
          {a.url && (
            <a className="src" href={a.url} target="_blank" rel="noopener noreferrer">
              {pick(L.source, locale)}
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" /></svg>
            </a>
          )}
        </div>
      </div>
      <Footer />
      <FloatCta />
    </>
  );
}
