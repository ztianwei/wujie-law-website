import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['zh', 'en'],
  defaultLocale: 'zh',
  // 中文在根路径（/about），英文带前缀（/en/about）——与 v2 的 URL 结构一致
  localePrefix: 'as-needed',
});

export type Locale = (typeof routing.locales)[number];
