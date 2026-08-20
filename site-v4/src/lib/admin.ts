/* 管理后台共享逻辑：API 调用、封面压缩、集合数据 hook */
'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Col } from './storage';

export type { VideoEntry, ArticleEntry, QaEntry, CaseEntry, MediaEntry, MediaTheme, QuoteEntry, ConsultEntry, SectionEntry, Col } from './storage';

/* 旧版把明文密码存在这里，现已改为 HttpOnly 会话 cookie；
 * 保留 key 只为登录时清掉遗留值。 */
export const LEGACY_PASS_KEY = 'wj-admin-pass';

export interface AdminUser {
  key: string;
  email: string;
  name: string;
  role: 'owner' | 'admin';
  /* 初始密码/被重置后为 true，需先改密码才能使用后台 */
  mustChangePwd?: boolean;
  disabled?: boolean;
  createdAt: string;
  lastLogin?: string;
}

/* 会话走 HttpOnly cookie，fetch 默认同源带上，请求体里不再有任何凭证 */
async function post(url: string, payload: Record<string, unknown>) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`);
  return d;
}

export const api = (payload: Record<string, unknown>) => post('/api/manage', payload);
export const authApi = (payload: Record<string, unknown>) => post('/api/auth', payload);
export const usersApi = (payload: Record<string, unknown>) => post('/api/users', payload);

/* 客户端压缩：最长边默认 720px JPEG（封面）；文章插图传 1400 */
export function compressImage(file: File, maxSide = 720): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(im.width, im.height));
      const c = document.createElement('canvas');
      c.width = Math.round(im.width * scale);
      c.height = Math.round(im.height * scale);
      c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    im.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片读取失败')); };
    im.src = url;
  });
}

export function useCol<T>(col: Col) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    try {
      if (col === 'consults') {
        /* 咨询数据含联系方式，无公开 GET，走密码保护的管理接口 */
        const d = await api({ op: 'list', col });
        setItems(d.items || []);
      } else {
        /* 文章公开接口默认不带正文，后台编辑器需要完整数据 */
        const r = await fetch(col === 'articles' ? '/api/articles?full=1' : `/api/${col}`, { cache: 'no-store' });
        setItems(r.ok ? await r.json() : []);
      }
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [col]);
  useEffect(() => { refresh(); }, [refresh]);
  return { items, loading, refresh };
}

export const QA_CATS = ['刑事', '民商事', '非诉及资本市场', '建筑工程', '其他'];

/* 预设分类的英文名：选中中文分类且英文栏为空时自动带出，可再修改 */
export const CAT_EN_MAP: Record<string, string> = {
  刑事: 'Criminal',
  民商事: 'Civil & Commercial',
  非诉及资本市场: 'Non-litigation & Capital Markets',
  建筑工程: 'Construction',
  其他: 'Others',
  /* 旧分类名与文章分类，保留映射便于历史数据编辑 */
  商事股权及投资并购: 'Corporate Equity & M&A',
  民事: 'Civil',
  刑事辩护: 'Criminal Defense',
  刑事合规: 'Criminal Compliance',
  数据合规: 'Data Compliance',
};
