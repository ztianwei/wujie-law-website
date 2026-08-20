import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Noto_Serif_SC, Noto_Sans_SC, Noto_Serif_JP, Noto_Sans_JP, Cormorant_Garamond } from 'next/font/google';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { routing, HTML_LANG } from '@/i18n/routing';
import Effects from '@/components/Effects';
import '../globals.css';
import '../site.css';

const serifSC = Noto_Serif_SC({
  weight: ['200', '300', '600', '700'],
  subsets: ['latin'],
  variable: '--font-serif-sc',
  display: 'swap',
});
const sansSC = Noto_Sans_SC({
  weight: ['300', '400'],
  subsets: ['latin'],
  variable: '--font-sans-sc',
  display: 'swap',
});
/* 日语汉字字形与简体中文不同（実/实、報/报、検/检），
 * 用中文字体渲染日文会出现明显的字形错误，必须单独加载日文字族 */
const serifJP = Noto_Serif_JP({
  weight: ['200', '300', '600', '700'],
  subsets: ['latin'],
  variable: '--font-serif-jp',
  display: 'swap',
});
const sansJP = Noto_Sans_JP({
  weight: ['300', '400'],
  subsets: ['latin'],
  variable: '--font-sans-jp',
  display: 'swap',
});
const cormorant = Cormorant_Garamond({
  weight: ['300', '400', '500', '700'],
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-cormorant',
  display: 'swap',
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ locale: string }> }
): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return {
    title: t('homeTitle'),
    description: t('homeDesc'),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html lang={HTML_LANG[locale] ?? 'zh-CN'}>
      <body className={`${serifSC.variable} ${sansSC.variable} ${serifJP.variable} ${sansJP.variable} ${cormorant.variable}`}>
        <NextIntlClientProvider>
          {children}
          <Effects />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
