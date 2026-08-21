/* 内容集合存取（videos / articles / qa …）
 *
 * 双驱动，由 STORAGE_DRIVER 选择，接口对调用方完全一致：
 *
 *   blob （默认，Vercel）：每个集合一个索引文件，文件名带时间戳版本号
 *     （idx/<col>-<ts>.json），写入永不覆盖旧文件 → 绕开 Vercel Blob 同名覆盖
 *     的边缘缓存延迟；读取取最新版本，写入成功后清理旧版本。共用同一个 Blob
 *     store（wujie-media），v2 与 v4 数据互通。
 *   local（自托管 ECS）：索引直接写 <DATA_DIR>/idx/<col>.json，写入走
 *     临时文件 + rename 原子替换，本地文件系统没有缓存延迟问题，因此不需要
 *     版本号，也不存在 blob 驱动那种连续写竞态。上传图片落 <DATA_DIR>/uploads/，
 *     由 nginx 直接 serve，URL 为 /uploads/... 相对路径。
 *
 * 注意：两个驱动的数据是各自独立的，切换驱动需要迁移数据（scripts/migrate-to-local.py）。 */
import { put, list, del as blobDel } from '@vercel/blob';
import { promises as fs } from 'node:fs';
import path from 'node:path';

/* 默认 blob——Vercel 上不设此变量即维持原行为 */
const DRIVER: 'blob' | 'local' = process.env.STORAGE_DRIVER === 'local' ? 'local' : 'blob';
const DATA_DIR = process.env.DATA_DIR || '/var/www/wujie-data';
/* 本地上传文件的 URL 前缀，nginx 中 alias 到 <DATA_DIR>/uploads/ */
const UPLOAD_PREFIX = '/uploads/';

export const COLS = ['videos', 'articles', 'qa', 'cases', 'media', 'mediathemes', 'quotes', 'consults', 'sections', 'users'] as const;
export type Col = (typeof COLS)[number];

/* 后台账号。含密码哈希，**绝不能走 manage 的通用 CRUD 或任何公开 GET**，
 * 只能经 /api/users（需登录 + 权限校验，返回前用 publicUser 剥掉 pwd）。 */
export interface UserEntry {
  key: string;
  email: string;
  name: string;
  /* owner 可管理账号且不可被删除/停用，admin 只管内容 */
  role: 'owner' | 'admin';
  /* scrypt 哈希；留空表示该账号尚未设置密码（预留给纯验证码登录） */
  pwd?: string;
  /* 初始密码/被重置后为 true：该账号在改掉密码前只能调用改密码接口 */
  mustChangePwd?: boolean;
  disabled?: boolean;
  createdAt: string;
  lastLogin?: string;
}

export interface VideoEntry {
  key: string;
  id: string | null;
  href: string;
  title: string;
  title_en?: string;
  title_ja?: string;
  cover: string;
  /* 板块：专业内容（默认）| 律师感悟 */
  section?: string;
  /* 微信视频号链接：微信内置浏览器拦截抖音域名，有此链接时微信内改跳视频号 */
  wx_href?: string;
}
export interface ArticleEntry {
  key: string;
  title: string;
  title_en?: string;
  title_ja?: string;
  subtitle?: string;
  subtitle_en?: string;
  subtitle_ja?: string;
  tag?: string;
  tag_en?: string;
  tag_ja?: string;
  source?: string;
  date?: string;
  url?: string;
  /* 站内正文（消毒后的 HTML）；有正文则列表链到站内详情页，否则仍外链 url */
  content?: string;
  content_en?: string;
  content_ja?: string;
}
export interface QaEntry {
  key: string;
  cat: string;
  cat_en?: string;
  cat_ja?: string;
  q: string;
  a: string;
  q_en?: string;
  q_ja?: string;
  a_en?: string;
  a_ja?: string;
}
/* 业务领域案例：cat/sub 为分类短标签与分组副标题（每条冗余存储，分组信息取该分类首条非空值） */
export interface CaseEntry {
  key: string;
  cat: string;
  sub?: string;
  cat_en?: string;
  cat_ja?: string;
  sub_en?: string;
  sub_ja?: string;
  name: string;
  result: string;
  name_en?: string;
  name_ja?: string;
  result_en?: string;
  result_ja?: string;
  personal: boolean;
}
/* 采访主题（独立实体）：名称/简介双语；列表顺序即页面分组顺序 */
export interface MediaTheme {
  key: string;
  name: string;
  name_en?: string;
  name_ja?: string;
  intro?: string;
  intro_en?: string;
  intro_ja?: string;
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
  year_ja?: string;
  title_en?: string;
  title_ja?: string;
  desc_en?: string;
  desc_ja?: string;
}
/* 武婕语录：cat 为主题（每条冗余存储，前台按出现顺序分组） */
export interface QuoteEntry {
  key: string;
  cat: string;
  text: string;
  source?: string;
  cat_en?: string;
  cat_ja?: string;
  text_en?: string;
  text_ja?: string;
  source_en?: string;
  source_ja?: string;
}
/* 内页可编辑区块（目前仅 about 页）：列表顺序即页面呈现顺序。
 * 某语言 body 为空则该语言不渲染此区块——中英文区块数量本就不一致
 * （英文页首有 lede 导语，中文没有）。 */
export const SECTION_TYPES = ['para', 'list', 'work', 'image', 'keywords', 'lede', 'tags'] as const;
export type SectionType = (typeof SECTION_TYPES)[number];
export interface SectionEntry {
  key: string;
  /* 所属页面，预留扩展到其他内页 */
  page: string;
  type: SectionType;
  /* h2 标题，留空则该区块不出标题；image 类型用作 alt */
  heading?: string;
  heading_en?: string;
  heading_ja?: string;
  /* 正文，格式随 type 而定，详见 lib/sections.ts */
  body: string;
  body_en?: string;
  body_ja?: string;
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
export type Entry = VideoEntry | ArticleEntry | QaEntry | CaseEntry | MediaEntry | MediaTheme | QuoteEntry | ConsultEntry | SectionEntry | UserEntry;

async function latestIndexBlob(col: Col) {
  const { blobs } = await list({ prefix: `idx/${col}-` });
  if (!blobs.length) return null;
  return blobs.sort(
    (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
  )[0];
}

const localIdxPath = (col: Col) => path.join(DATA_DIR, 'idx', `${col}.json`);

export async function readCol<T = Entry>(col: Col): Promise<T[]> {
  if (DRIVER === 'local') {
    try {
      return JSON.parse(await fs.readFile(localIdxPath(col), 'utf8')) as T[];
    } catch (e) {
      /* 集合还没有任何数据时按空处理，其余错误照常抛出 */
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return [];
      throw e;
    }
  }
  const b = await latestIndexBlob(col);
  if (!b) return [];
  const r = await fetch(`${b.url}?t=${Date.now()}`, { cache: 'no-store' });
  if (!r.ok) return [];
  return r.json();
}

export async function writeCol(col: Col, items: Entry[]) {
  if (DRIVER === 'local') {
    const p = localIdxPath(col);
    await fs.mkdir(path.dirname(p), { recursive: true });
    /* 先写临时文件再 rename：同目录 rename 是原子操作，读方永远看不到半截 JSON */
    const tmp = `${p}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(items), 'utf8');
    await fs.rename(tmp, p);
    return;
  }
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
    await Promise.all(sorted.slice(1).map((b) => blobDel(b.url).catch(() => {})));
  } catch {
    /* 清理失败不影响主流程 */
  }
}

/* 是否为本模块管理的上传图片（Blob 绝对 URL 或本地 /uploads/ 相对路径）。
 * 迁移期间两种形态可能并存，故都要识别。
 * sections 的 body 多为正文文本，靠此函数滤掉非图片内容。 */
export function isUploadedImage(u: unknown): u is string {
  return (
    typeof u === 'string' &&
    (u.includes('.blob.vercel-storage.com/') || u.startsWith(UPLOAD_PREFIX))
  );
}

/* 删除上传的图片，按 URL 形态分发，失败不抛（清理是尽力而为） */
export async function deleteUpload(url: string) {
  if (!isUploadedImage(url)) return;
  if (url.startsWith(UPLOAD_PREFIX)) {
    const abs = path.join(DATA_DIR, url.slice(1));
    /* 防路径穿越：解析后必须仍在 uploads 目录内 */
    const root = path.join(DATA_DIR, 'uploads') + path.sep;
    if (!path.resolve(abs).startsWith(path.resolve(root))) return;
    await fs.unlink(abs).catch(() => {});
    return;
  }
  await blobDel(url).catch(() => {});
}

/* 上传图片（base64 data URL）。dir 为子目录：covers（封面/配图）或 articles（文章正文插图） */
export async function uploadCover(key: string, image: string, imageType?: string, dir: 'covers' | 'articles' = 'covers') {
  const b64 = String(image).replace(/^data:[^;]+;base64,/, '');
  const buf = Buffer.from(b64, 'base64');
  if (buf.length > 5 * 1024 * 1024) throw new Error('图片过大（>5MB）');
  if (DRIVER === 'local') {
    /* key 来自条目数据，落盘前必须消毒，否则可能路径穿越 */
    const safe = String(key).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 80) || 'img';
    const ext = imageType?.includes('png') ? 'png' : imageType?.includes('webp') ? 'webp' : 'jpg';
    const name = `${safe}-${Date.now()}.${ext}`;
    const absDir = path.join(DATA_DIR, 'uploads', dir);
    await fs.mkdir(absDir, { recursive: true });
    await fs.writeFile(path.join(absDir, name), buf);
    return `${UPLOAD_PREFIX}${dir}/${name}`;
  }
  const blob = await put(`manual/${dir}/${key}-${Date.now()}.jpg`, buf, {
    access: 'public',
    addRandomSuffix: false,
    contentType: imageType || 'image/jpeg',
  });
  return blob.url;
}
