'use client';

/* 顶部导航 + 移动端全屏菜单（自 site-v2 top_nav/menu_overlay 移植）
 * variant="home"：首页样式（无居中品牌、右上语言切换）
 * variant="page"：内页样式（品牌绝对居中、语言切换在页脚） */
import { useState, useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

/* 语言名用各自的语言写——切换器给的是「你要去哪」，读者未必懂当前语言 */
const LOCALE_LABEL: Record<string, string> = { zh: '中文', en: 'EN', ja: '日本語' };

const ROUTES = [
  { key: 'home', href: '/' },
  { key: 'about', href: '/about' },
  { key: 'practice', href: '/practice' },
  { key: 'teaching', href: '/teaching' },
  { key: 'media', href: '/media' },
  { key: 'articles', href: '/articles' },
  { key: 'quotes', href: '/quotes' },
  { key: 'videos', href: '/videos' },
  { key: 'qa', href: '/qa' },
  { key: 'contact', href: '/contact' },
] as const;

export default function Header({ variant }: { variant: 'home' | 'page' }) {
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const otherLocales = routing.locales.filter((l) => l !== locale);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  useEffect(() => { setOpen(false); }, [pathname]);

  const navLink = (r: (typeof ROUTES)[number]) => (
    <Link key={r.key} href={r.href} className={pathname === r.href ? 'is-current' : undefined}>
      {t(`nav.${r.key}`)}
    </Link>
  );

  return (
    <>
      <header className="top">
        <nav className="top-links left" aria-label={t('common.navAriaL')}>
          {ROUTES.slice(0, 5).map(navLink)}
        </nav>
        {variant === 'page' ? (
          <div className="top-mid">
            <Link className="top-brand" href="/">
              <span className="zh">{t('brand.name')}</span>
              <span className="tag">{t('brand.tag')}</span>
            </Link>
          </div>
        ) : (
          <div style={{ width: 1 }} />
        )}
        <nav className="top-links right" aria-label={t('common.navAriaR')}>
          {ROUTES.slice(5).map(navLink)}
          {variant === 'home' && otherLocales.map((l) => (
            <Link key={l} className="lang" href={pathname} locale={l}>
              {LOCALE_LABEL[l]}
            </Link>
          ))}
        </nav>
        <button
          className={`top-toggle${open ? ' is-open' : ''}`}
          id="navToggle"
          aria-label={t('common.toggleAria')}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span></span><span></span>
        </button>
      </header>

      <div className={`menu-overlay${open ? ' is-open' : ''}`} id="menuOverlay" aria-hidden={!open}>
        <nav className="menu-list" aria-label={t('common.menuAria')}>
          {ROUTES.map((r, i) => (
            <Link
              key={r.key}
              href={r.href}
              style={{ '--i': i } as React.CSSProperties}
              className={pathname === r.href ? 'is-current' : undefined}
              onClick={() => setOpen(false)}
            >
              {t(`nav.${r.key}`)}
            </Link>
          ))}
          {otherLocales.map((l, i) => (
            <Link
              key={l}
              className="lang"
              href={pathname}
              locale={l}
              style={{ '--i': ROUTES.length + i } as React.CSSProperties}
              onClick={() => setOpen(false)}
            >
              {LOCALE_LABEL[l]}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
