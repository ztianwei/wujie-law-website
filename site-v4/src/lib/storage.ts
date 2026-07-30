/* 内容集合存取（videos / articles / qa）
 * 与 site-v2 完全同构：每个集合一个索引文件，文件名带时间戳版本号
 * （idx/<col>-<ts>.json），写入永不覆盖旧文件 → 绕开 Vercel Blob 同名覆盖的
 * 边缘缓存延迟；读取取最新版本，写入成功后清理旧版本。
 * 共用同一个 Blob store（wujie-media），v2 与 v4 数据互通。
 * 迁阿里云时仅需把本文件换成本地文件/OSS 实现，接口不变。 */
import { put, list, del } from '@vercel/blob';

export const COLS = ['videos', 'articles', 'qa', 'cases', 'media', 'mediathemes', 'quotes', 'consults'] as const;
export type Col = (typeof COLS)[number];

export interface VideoEntry {
  key: string;
  id: string | null;
  href: string;
  title: string;
  title_en?: string;
  cover: string;
  /* 板块：专业内容（默认）| 律师感悟 */
  section?: string;
}
export interface ArticleEntry {
  key: string;
  title: string;
  title_en?: string;
  tag?: string;
  tag_en?: string;
  source?: string;
  date?: string;
  url?: string;
}
export interface QaEntry {
  key: string;
  cat: string;
  cat_en?: string;
  q: string;
  a: string;
  q_en?: string;
  a_en?: string;
}
/* 业务领域案例：cat/sub 为分类短标签与分组副标题（每条冗余存储，分组信息取该分类首条非空值） */
export interface CaseEntry {
  key: string;
  cat: string;
  sub?: string;
  cat_en?: string;
  sub_en?: string;
  name: string;
  result: string;
  name_en?: string;
  result_en?: string;
  personal: boolean;
}
/* 采访主题（独立实体）：名称/简介双语；列表顺序即页面分组顺序 */
export interface MediaTheme {
  key: string;
  name: string;
  name_en?: string;
  intro?: string;
  intro_en?: string;
}
export interface MediaEntry {
  key: string;
  /* 所属主题的 key（空 = 无主题，页面单独成组不出标题） */
  theme?: string;
  year: string;
  title: string;
  desc: string;
  url?: string;
  img?: string;
  caption?: string;
  year_en?: string;
  title_en?: string;
  desc_en?: string;
}
/* 武婕语录：cat 为主题（每条冗余存储，前台按出现顺序分组） */
export interface QuoteEntry {
  key: string;
  cat: string;
  text: string;
  source?: string;
  cat_en?: string;
  text_en?: string;
  source_en?: string;
}
export interface ConsultEntry {
  key: string;
  type: 'consult' | 'question';
  name: string;
  contact: string;
  msg: string;
  ts: string;
  read?: boolean;
}
export type Entry = VideoEntry | ArticleEntry | QaEntry | CaseEntry | MediaEntry | MediaTheme | QuoteEntry | ConsultEntry;

async function latestIndexBlob(col: Col) {
  const { blobs } = await list({ prefix: `idx/${col}-` });
  if (!blobs.length) return null;
  return blobs.sort(
    (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
  )[0];
}

export async function readCol<T = Entry>(col: Col): Promise<T[]> {
  const b = await latestIndexBlob(col);
  if (!b) return [];
  const r = await fetch(`${b.url}?t=${Date.now()}`, { cache: 'no-store' });
  if (!r.ok) return [];
  return r.json();
}

export async function writeCol(col: Col, items: Entry[]) {
  await put(`idx/${col}-${Date.now()}.json`, JSON.stringify(items), {
    access: 'public',
    /* 咨询数据含联系方式，文件名加随机后缀防 URL 被猜测；读取走 list() 不受影响 */
    addRandomSuffix: col === 'consults',
    contentType: 'application/json',
  });
  try {
    const { blobs } = await list({ prefix: `idx/${col}-` });
    const sorted = blobs.sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );
    await Promise.all(sorted.slice(1).map((b) => del(b.url).catch(() => {})));
  } catch {
    /* 清理失败不影响主流程 */
  }
}

export function isBlobUrl(u: unknown): u is string {
  return typeof u === 'string' && u.includes('.blob.vercel-storage.com/');
}

export async function uploadCover(key: string, image: string, imageType?: string) {
  const b64 = String(image).replace(/^data:[^;]+;base64,/, '');
  const buf = Buffer.from(b64, 'base64');
  if (buf.length > 5 * 1024 * 1024) throw new Error('图片过大（>5MB）');
  const blob = await put(`manual/covers/${key}-${Date.now()}.jpg`, buf, {
    access: 'public',
    addRandomSuffix: false,
    contentType: imageType || 'image/jpeg',
  });
  return blob.url;
}
