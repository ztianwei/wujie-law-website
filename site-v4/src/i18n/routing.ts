import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['zh', 'en', 'ja'],
  defaultLocale: 'zh',
  // 中文在根路径（/about），其余语言带前缀（/en/about、/ja/about）——与 v2 的 URL 结构一致
  localePrefix: 'as-needed',
});

/* html lang 属性；日语用 ja 触发浏览器的日文字形选择 */
export const HTML_LANG: Record<string, string> = { zh: 'zh-CN', en: 'en', ja: 'ja' };

export type Locale = (typeof routing.locales)[number];
