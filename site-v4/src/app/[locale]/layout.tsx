import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Noto_Serif_SC, Noto_Sans_SC, Cormorant_Garamond } from 'next/font/google';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { routing } from '@/i18n/routing';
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
    <html lang={locale === 'zh' ? 'zh-CN' : 'en'}>
      <body className={`${serifSC.variable} ${sansSC.variable} ${cormorant.variable}`}>
        <NextIntlClientProvider>
          {children}
          <Effects />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
