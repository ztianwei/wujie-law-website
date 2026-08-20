import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import ContentPage, { contentPageTitle } from '@/components/ContentPage';

const SLUG = 'about';

/* 内容改为运行时读 sections（Blob）。
 * 不能用 ISR：storage.readCol 刻意带 cache:'no-store'（绕开 Blob 边缘缓存），
 * 会让页面在 revalidate 时 static→dynamic 而整页 500。
 * 这里直接走动态渲染——仍是服务端渲染，SEO 不受影响，后台改完即刻可见；
 * 本页流量很低，每次多一次 Blob 读取可接受。 */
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
