'use client';

/* 悬浮预约按钮（联系页不显示；页脚可见时由 site-effects 隐藏） */
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { ArrowIcon } from './Icons';

export default function FloatCta() {
  const t = useTranslations();
  const pathname = usePathname();
  if (pathname === '/contact') return null;
  return (
    <Link className="btn btn-wine float-cta" href="/contact">
      {t('common.cta')}
      <ArrowIcon />
    </Link>
  );
}
