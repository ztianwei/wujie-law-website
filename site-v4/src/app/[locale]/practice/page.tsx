import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import ContentPage, { contentPageTitle } from '@/components/ContentPage';

const SLUG = 'practice';

/* 页顶「常年法律顾问客户」区块运行时读 sections，与 about 同理不能用 ISR（见 about/page.tsx） */
export const dynamic = 'force-dynamic';

export async function generateMetadata(
  { params }: { params: Promise<{ locale: string }> }
): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return { title: contentPageTitle(locale, SLUG, t('titleSuffix')) };
}

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ContentPage locale={locale} slug={SLUG} />;
}
