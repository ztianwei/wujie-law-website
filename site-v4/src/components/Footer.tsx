'use client';

/* 内页页脚（含语言切换，自 site-v2 content_page 移植） */
import { useTranslations, useLocale } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';

export default function Footer() {
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  const otherLocale = locale === 'zh' ? 'en' : 'zh';

  return (
    <footer className="footer">
      <p className="footer-name">{t('brand.name')}</p>
      <p className="footer-meta" dangerouslySetInnerHTML={{ __html: t.raw('common.footerMeta') }} />
      <p className="footer-lang">
        <Link href={pathname} locale={otherLocale}>{t('common.langLabel')}</Link>
      </p>
    </footer>
  );
}
