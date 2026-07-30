'use client';

/* 每次路由变更后初始化站点交互（reveal / 视差 / 动态数据渲染等） */
import { useEffect } from 'react';
import { usePathname } from '@/i18n/navigation';
import { initSiteEffects } from '@/lib/site-effects';

export default function Effects() {
  const pathname = usePathname();
  useEffect(() => initSiteEffects(), [pathname]);
  return null;
}
