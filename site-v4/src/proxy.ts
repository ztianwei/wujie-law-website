import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

export default createMiddleware(routing);

export const config = {
  // 排除 api、admin、Next 内部路径与静态资源
  matcher: '/((?!api|admin|_next|_vercel|.*\\..*).*)',
};
