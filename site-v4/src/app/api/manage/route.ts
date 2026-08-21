/* POST /api/manage — 管理端：法律视界 / 文章观点 / 在线问答 CRUD（密码校验）
 * body: { pass, col: 'videos'|'articles'|'qa', op, ...payload }
 * ops: auth | add | update | del | move | import
 * 与 site-v2 的 api/manage.js 行为一致，共用同一 Blob store。 */
import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { currentUser } from '@/lib/auth';
import {
  readCol, writeCol, uploadCover, isUploadedImage, deleteUpload, SECTION_TYPES,
  type Col, type Entry, type VideoEntry, type ArticleEntry, type QaEntry, type MediaEntry,
  type SectionType, type SectionEntry,
} from '@/lib/storage';
import { sanitizeArticleHtml, extractUploadedImages } from '@/lib/article-html';

/* 条目携带的上传图片（视频封面 / 媒体配图 / image 区块），删除条目时一并清理。
 * sections 的 body 多数是正文文本，isUploadedImage 会自动滤掉，只留真正的图片 URL */
function entryUploadedImages(entry: Entry) {
  const a = entry as ArticleEntry;
  return [
    (entry as VideoEntry).cover,
    (entry as MediaEntry).img,
    (entry as SectionEntry).body,
    /* 文章正文里的插图 */
    ...extractUploadedImages(a.content), ...extractUploadedImages(a.content_en), ...extractUploadedImages(a.content_ja),
  ].filter(isUploadedImage);
}
const ARTICLE_CONTENT_FIELDS = ['content', 'content_en', 'content_ja'] as const;

export const dynamic = 'force-dynamic';

const LINK_RE = /https?:\/\/(?:v\.douyin\.com|www\.douyin\.com)\/[^\s，,、】一-鿿]+/;

const clean = (s: unknown) => String(s ?? '').trim();

function cleanTitle(s: unknown) {
  return String(s ?? '').replace(/#\s*[^#\s]+/g, '').replace(/\s+/g, ' ').trim();
}

/* 分享文本里【…的作品】与链接之间的部分即标题 */
function parseShareTitle(text: string) {
  const m = text.match(/】([^]*?)https?:\/\//);
  return cleanTitle(m ? m[1] : '');
}

async function resolveId(link: string) {
  let m = link.match(/douyin\.com\/video\/(\d+)/);
  if (m) return m[1];
  try {
    const r = await fetch(link, { redirect: 'manual' });
    m = (r.headers.get('location') || '').match(/video\/(\d+)/);
    if (m) return m[1];
  } catch { /* 短链解析失败不阻塞 */ }
  return null;
}

const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: '请求体必须是 JSON' }, 400);
  }
  /* 认证有两条路：
   *   1. 会话 cookie —— 人在后台操作，可追溯到具体账号
   *   2. ADMIN_PASS 运维令牌 —— 备份/迁移脚本用，不再是人的登录方式
   * 两者都没有则拒绝。 */
  const me = await currentUser(req);
  const opsToken = !!process.env.ADMIN_PASS && body.pass === process.env.ADMIN_PASS;
  if (!me && !opsToken) return json({ error: '未登录' }, 401);
  /* 初始密码未修改前不放行任何内容操作——前端会引导，但拦截必须在后端 */
  if (me?.mustChangePwd) return json({ error: '请先修改初始密码' }, 403);

  const op = (body.op as string) || 'add';
  if (op === 'auth') return json({ ok: true, user: me ? { email: me.email, name: me.name, role: me.role } : null });

  /* users 含密码哈希，只能走 /api/users（有权限校验与脱敏）。
   * 必须显式拒绝：下面的白名单对未知 col 会静默回落成 videos，
   * 否则一个 col:'users' 的请求会变成对 videos 的误操作。 */
  if (body.col === 'users') return json({ error: '账号请在「账号管理」中操作' }, 403);

  const col: Col = ['articles', 'qa', 'cases', 'media', 'mediathemes', 'quotes', 'consults', 'sections'].includes(body.col as string)
    ? (body.col as Col) : 'videos';

  /* sections 参与页面的服务端渲染（不像其他集合由客户端重建），
   * 写入后必须让 about 页的静态缓存失效，否则后台改完前台不变 */
  const done = (data: unknown) => {
    if (col === 'sections') {
      for (const p of ['/[locale]/about', '/[locale]'] as const) revalidatePath(p, 'page');
      for (const p of ['/about', '/en/about', '/ja/about', '/', '/en', '/ja']) revalidatePath(p);
    }
    return json(data);
  };

  try {
    const items = await readCol(col);

    /* 管理端拉取列表（consults 含联系方式，不提供公开 GET，只能带密码读取） */
    if (op === 'list') return json({ items });

    /* 编辑器正文插图上传：只存文件、返回 URL，正文保存时一并入库 */
    if (op === 'upload') {
      if (col !== 'articles') return json({ error: '仅文章支持正文插图' }, 400);
      if (!body.image) return json({ error: '缺少图片' }, 400);
      const url = await uploadCover(String(body.key || 'draft'), String(body.image), body.imageType as string, 'articles');
      return json({ ok: true, url });
    }

    if (op === 'import') {
      if (!Array.isArray(body.items)) return json({ error: 'items 必须是数组' }, 400);
      await writeCol(col, body.items as Entry[]);
      return done({ ok: true, count: body.items.length });
    }

    if (op === 'reorder') {
      const keys = body.keys as string[];
      if (!Array.isArray(keys) || !keys.length) return json({ error: 'keys 必须是数组' }, 400);
      const map = new Map(items.map((i) => [i.key, i]));
      if (new Set(keys).size !== keys.length || keys.some((k) => !map.has(k))) {
        return json({ error: '顺序数据与当前列表不一致，请刷新后重试' }, 409);
      }
      if (keys.length === items.length) {
        await writeCol(col, keys.map((k) => map.get(k)!));
      } else {
        /* 子集排序（sections 按 page 分面板）：只在这些条目原本占据的位置上重排，其余不动 */
        const moving = new Set(keys);
        const slots: number[] = [];
        items.forEach((it, i) => { if (moving.has(it.key)) slots.push(i); });
        const next = [...items];
        keys.forEach((k, i) => { next[slots[i]] = map.get(k)!; });
        await writeCol(col, next);
      }
      return done({ ok: true });
    }

    if (op === 'bulkdel') {
      const keys = new Set((body.keys as string[]) || []);
      if (!keys.size) return json({ error: 'keys 不能为空' }, 400);
      const removed = items.filter((v) => keys.has(v.key));
      if (!removed.length) return json({ error: '未找到条目' }, 404);
      await writeCol(col, items.filter((v) => !keys.has(v.key)));
      for (const entry of removed) {
        for (const u of entryUploadedImages(entry)) { await deleteUpload(u); }
      }
      return done({ ok: true, count: removed.length });
    }

    if (op === 'del') {
      const entry = items.find((v) => v.key === body.key);
      if (!entry) return json({ error: '未找到该条目' }, 404);
      await writeCol(col, items.filter((v) => v.key !== body.key));
      for (const u of entryUploadedImages(entry)) { await deleteUpload(u); }
      return done({ ok: true });
    }

    if (op === 'move') {
      const i = items.findIndex((v) => v.key === body.key);
      if (i < 0) return json({ error: '未找到该条目' }, 404);
      const dir = body.dir as string;
      let j = dir === 'up' ? i - 1 : dir === 'down' ? i + 1 : dir === 'top' ? 0 : i;
      j = Math.max(0, Math.min(items.length - 1, j));
      if (j !== i) {
        const [e] = items.splice(i, 1);
        items.splice(j, 0, e);
        await writeCol(col, items);
      }
      return done({ ok: true });
    }

    if (op === 'update') {
      const entry = items.find((v) => v.key === body.key) as Record<string, unknown> | undefined;
      if (!entry) return json({ error: '未找到该条目' }, 404);
      const f = (body.fields || {}) as Record<string, unknown>;
      if (col === 'consults') {
        if ('read' in f) entry.read = Boolean(f.read);
        await writeCol(col, items);
        return json({ ok: true, entry });
      }
      const allowed = col === 'videos' ? ['title', 'title_en', 'title_ja', 'href', 'wx_href', 'section']
        : col === 'qa' ? ['cat', 'cat_en', 'cat_ja', 'q', 'a', 'q_en', 'q_ja', 'a_en', 'a_ja']
        : col === 'cases' ? ['cat', 'sub', 'cat_en', 'cat_ja', 'sub_en', 'sub_ja', 'name', 'result', 'name_en', 'name_ja', 'result_en', 'result_ja']
        : col === 'media' ? ['theme', 'year', 'title', 'desc', 'url', 'img', 'caption', 'year_en', 'year_ja', 'title_en', 'title_ja', 'desc_en', 'desc_ja']
        : col === 'mediathemes' ? ['name', 'name_en', 'name_ja', 'intro', 'intro_en', 'intro_ja']
        : col === 'quotes' ? ['cat', 'text', 'source', 'cat_en', 'cat_ja', 'text_en', 'text_ja', 'source_en', 'source_ja']
        : col === 'sections' ? ['page', 'type', 'heading', 'heading_en', 'heading_ja', 'body', 'body_en', 'body_ja']
        : ['title', 'title_en', 'title_ja', 'subtitle', 'subtitle_en', 'subtitle_ja', 'tag', 'tag_en', 'tag_ja', 'source', 'date', 'url'];
      for (const k of allowed) if (k in f) entry[k] = clean(f[k]);
      if (col === 'articles') {
        /* 正文走白名单消毒而非 clean；被替换掉的站内插图顺手删文件 */
        const before = entryUploadedImages(entry as unknown as Entry);
        for (const k of ARTICLE_CONTENT_FIELDS) if (k in f) entry[k] = sanitizeArticleHtml(f[k]);
        const after = new Set(entryUploadedImages(entry as unknown as Entry));
        for (const u of before) if (!after.has(u)) await deleteUpload(u);
      }
      if (col === 'sections' && !SECTION_TYPES.includes(entry.type as SectionType)) {
        return json({ error: `区块类型无效：${String(entry.type)}` }, 400);
      }
      /* image 区块的图片存在 body 里 */
      if (col === 'sections' && body.image) {
        const old = entry.body;
        entry.body = await uploadCover(String(entry.key), String(body.image), body.imageType as string);
        if (isUploadedImage(old)) await deleteUpload(old);
      }
      if (col === 'cases' && 'personal' in f) entry.personal = Boolean(f.personal);
      if (col === 'videos' && body.image) {
        const old = entry.cover;
        entry.cover = await uploadCover(String(entry.key), String(body.image), body.imageType as string);
        if (isUploadedImage(old)) await deleteUpload(old);
      }
      if (col === 'media' && body.image) {
        const old = entry.img;
        entry.img = await uploadCover(String(entry.key), String(body.image), body.imageType as string);
        if (isUploadedImage(old)) await deleteUpload(old);
      }
      await writeCol(col, items);
      return done({ ok: true, entry });
    }

    /* op: add */
    if (col === 'sections') {
      const type = clean(body.type) as SectionType;
      if (!SECTION_TYPES.includes(type)) return json({ error: '请选择区块类型' }, 400);
      const entry = {
        key: String(Date.now()),
        page: clean(body.page) || 'about',
        type,
        heading: clean(body.heading), heading_en: clean(body.heading_en), heading_ja: clean(body.heading_ja),
        body: clean(body.body), body_en: clean(body.body_en), body_ja: clean(body.body_ja),
      };
      if (body.image) {
        entry.body = await uploadCover(entry.key, String(body.image), body.imageType as string);
      }
      if (!entry.body && !entry.body_en) return json({ error: '中英文正文至少填一个' }, 400);
      await writeCol(col, [...items, entry] as Entry[]);
      return done({ ok: true, entry });
    }

    if (col === 'cases') {
      const name = clean(body.name);
      const result = clean(body.result);
      if (!name || !clean(body.cat)) return json({ error: '请填写分类和案件名称' }, 400);
      const entry = {
        key: String(Date.now()),
        cat: clean(body.cat), sub: clean(body.sub),
        cat_en: clean(body.cat_en),
        cat_ja: clean(body.cat_ja), sub_en: clean(body.sub_en), sub_ja: clean(body.sub_ja),
        name, result,
        name_en: clean(body.name_en),
        name_ja: clean(body.name_ja), result_en: clean(body.result_en), result_ja: clean(body.result_ja),
        personal: Boolean(body.personal),
      };
      await writeCol(col, [...items, entry] as Entry[]);
      return json({ ok: true, entry });
    }

    if (col === 'mediathemes') {
      const name = clean(body.name);
      if (!name) return json({ error: '请填写主题名称' }, 400);
      const entry = {
        key: String(Date.now()),
        name, name_en: clean(body.name_en), name_ja: clean(body.name_ja),
        intro: clean(body.intro), intro_en: clean(body.intro_en), intro_ja: clean(body.intro_ja),
      };
      await writeCol(col, [...items, entry] as Entry[]);
      return json({ ok: true, entry });
    }

    if (col === 'media') {
      const title = clean(body.title);
      if (!title) return json({ error: '请填写标题' }, 400);
      const entry = {
        key: String(Date.now()),
        theme: clean(body.theme),
        year: clean(body.year), title, desc: clean(body.desc),
        url: clean(body.url), img: clean(body.img), caption: clean(body.caption),
        year_en: clean(body.year_en),
        year_ja: clean(body.year_ja), title_en: clean(body.title_en), title_ja: clean(body.title_ja), desc_en: clean(body.desc_en), desc_ja: clean(body.desc_ja),
      };
      if (body.image) {
        entry.img = await uploadCover(entry.key, String(body.image), body.imageType as string);
      }
      await writeCol(col, [...items, entry] as Entry[]);
      return json({ ok: true, entry });
    }

    if (col === 'quotes') {
      const text = clean(body.text);
      if (!text || !clean(body.cat)) return json({ error: '请填写主题和语录内容' }, 400);
      const entry = {
        key: String(Date.now()),
        cat: clean(body.cat), text, source: clean(body.source),
        cat_en: clean(body.cat_en),
        cat_ja: clean(body.cat_ja), text_en: clean(body.text_en), text_ja: clean(body.text_ja), source_en: clean(body.source_en), source_ja: clean(body.source_ja),
      };
      await writeCol(col, [...items, entry] as Entry[]);
      return json({ ok: true, entry });
    }

    if (col === 'qa') {
      const q = clean(body.q);
      const a = clean(body.a);
      if (!q || !a) return json({ error: '请填写问题和回答' }, 400);
      const entry: QaEntry = {
        key: String(Date.now()),
        cat: clean(body.cat), cat_en: clean(body.cat_en), cat_ja: clean(body.cat_ja), q, a,
        q_en: clean(body.q_en),
        q_ja: clean(body.q_ja), a_en: clean(body.a_en), a_ja: clean(body.a_ja),
      };
      await writeCol(col, [entry, ...items]);
      return json({ ok: true, entry });
    }

    if (col === 'articles') {
      const title = clean(body.title);
      if (!title) return json({ error: '请填写标题' }, 400);
      const entry: ArticleEntry = {
        key: String(Date.now()),
        title,
        title_en: clean(body.title_en),
        title_ja: clean(body.title_ja),
        subtitle: clean(body.subtitle),
        subtitle_en: clean(body.subtitle_en),
        subtitle_ja: clean(body.subtitle_ja),
        tag: clean(body.tag),
        tag_en: clean(body.tag_en),
        tag_ja: clean(body.tag_ja),
        source: clean(body.source),
        date: clean(body.date),
        url: clean(body.url),
        content: sanitizeArticleHtml(body.content),
        content_en: sanitizeArticleHtml(body.content_en),
        content_ja: sanitizeArticleHtml(body.content_ja),
      };
      await writeCol(col, [entry, ...items]);
      return json({ ok: true, entry });
    }

    /* videos add */
    const shareText = String(body.shareText || '');
    const linkMatch = shareText.match(LINK_RE);
    if (!linkMatch) return json({ error: '未在分享文本中找到抖音链接' }, 400);
    const link = linkMatch[0].replace(/[)）.。;；'"]+$/, '');
    const title = cleanTitle(body.title) || parseShareTitle(shareText);
    if (!title) return json({ error: '未解析出标题，请手动填写标题' }, 400);
    const id = await resolveId(link);
    const key = id || String(Date.now());
    if (id && (items as VideoEntry[]).some((v) => v.id === id)) {
      return json({ error: '该视频已存在' }, 409);
    }
    if (!body.image) return json({ error: '请上传封面图片' }, 400);
    const cover = await uploadCover(key, String(body.image), body.imageType as string);
    const entry: VideoEntry = {
      key, id,
      href: id ? `https://www.douyin.com/video/${id}` : link,
      title,
      title_en: clean(body.title_en),
      title_ja: clean(body.title_ja),
      cover,
      section: clean(body.section) || '专业内容',
      wx_href: clean(body.wx_href),
    };
    await writeCol(col, [entry, ...items]);
    return json({ ok: true, entry });
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
}
