/* 管理后台共享逻辑：API 调用、封面压缩、集合数据 hook */
'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Col } from './storage';

export type { VideoEntry, ArticleEntry, QaEntry, CaseEntry, MediaEntry, MediaTheme, QuoteEntry, ConsultEntry, Col } from './storage';

export const PASS_KEY = 'wj-admin-pass';

export function getPass() {
  return typeof window === 'undefined' ? '' : localStorage.getItem(PASS_KEY) || '';
}

export async function api(payload: Record<string, unknown>) {
  const r = await fetch('/api/manage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pass: getPass(), ...payload }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`);
  return d;
}

/* 客户端压缩：最长边 720px JPEG，避免上传原图 */
export function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      const scale = Math.min(1, 720 / Math.max(im.width, im.height));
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
        const r = await fetch(`/api/${col}`, { cache: 'no-store' });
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
