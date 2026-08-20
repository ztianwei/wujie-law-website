'use client';

/* 内页页脚（含语言切换，自 site-v2 content_page 移植） */
import { useTranslations, useLocale } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

const LOCALE_LABEL: Record<string, string> = { zh: '中文', en: 'EN', ja: '日本語' };

export default function Footer() {
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  const otherLocales = routing.locales.filter((l) => l !== locale);

  return (
    <footer className="footer">
      <p className="footer-name">{t('brand.name')}</p>
      <p className="footer-meta" dangerouslySetInnerHTML={{ __html: t.raw('common.footerMeta') }} />
      <p className="footer-lang">
        {otherLocales.map((l) => (
          <Link key={l} href={pathname} locale={l}>{LOCALE_LABEL[l]}</Link>
        ))}
      </p>
    </footer>
  );
}
