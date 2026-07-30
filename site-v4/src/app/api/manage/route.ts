/* POST /api/manage — 管理端：法律视界 / 文章观点 / 在线问答 CRUD（密码校验）
 * body: { pass, col: 'videos'|'articles'|'qa', op, ...payload }
 * ops: auth | add | update | del | move | import
 * 与 site-v2 的 api/manage.js 行为一致，共用同一 Blob store。 */
import { NextRequest, NextResponse } from 'next/server';
import { del } from '@vercel/blob';
import {
  readCol, writeCol, uploadCover, isBlobUrl,
  type Col, type Entry, type VideoEntry, type ArticleEntry, type QaEntry, type MediaEntry,
} from '@/lib/storage';

/* 条目携带的 Blob 图片（视频封面 / 媒体配图），删除条目时一并清理 */
function entryBlobImages(entry: Entry) {
  return [(entry as VideoEntry).cover, (entry as MediaEntry).img].filter(isBlobUrl);
}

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
  if (!process.env.ADMIN_PASS || body.pass !== process.env.ADMIN_PASS) {
    return json({ error: '密码错误' }, 401);
  }
  const op = (body.op as string) || 'add';
  if (op === 'auth') return json({ ok: true });

  const col: Col = ['articles', 'qa', 'cases', 'media', 'mediathemes', 'quotes', 'consults'].includes(body.col as string)
    ? (body.col as Col) : 'videos';

  try {
    const items = await readCol(col);

    /* 管理端拉取列表（consults 含联系方式，不提供公开 GET，只能带密码读取） */
    if (op === 'list') return json({ items });

    if (op === 'import') {
      if (!Array.isArray(body.items)) return json({ error: 'items 必须是数组' }, 400);
      await writeCol(col, body.items as Entry[]);
      return json({ ok: true, count: body.items.length });
    }

    if (op === 'reorder') {
      const keys = body.keys as string[];
      if (!Array.isArray(keys)) return json({ error: 'keys 必须是数组' }, 400);
      const map = new Map(items.map((i) => [i.key, i]));
      if (keys.length !== items.length || keys.some((k) => !map.has(k))) {
        return json({ error: '顺序数据与当前列表不一致，请刷新后重试' }, 409);
      }
      await writeCol(col, keys.map((k) => map.get(k)!));
      return json({ ok: true });
    }

    if (op === 'bulkdel') {
      const keys = new Set((body.keys as string[]) || []);
      if (!keys.size) return json({ error: 'keys 不能为空' }, 400);
      const removed = items.filter((v) => keys.has(v.key));
      if (!removed.length) return json({ error: '未找到条目' }, 404);
      await writeCol(col, items.filter((v) => !keys.has(v.key)));
      for (const entry of removed) {
        for (const u of entryBlobImages(entry)) { try { await del(u); } catch { /* ignore */ } }
      }
      return json({ ok: true, count: removed.length });
    }

    if (op === 'del') {
      const entry = items.find((v) => v.key === body.key);
      if (!entry) return json({ error: '未找到该条目' }, 404);
      await writeCol(col, items.filter((v) => v.key !== body.key));
      for (const u of entryBlobImages(entry)) { try { await del(u); } catch { /* ignore */ } }
      return json({ ok: true });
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
      return json({ ok: true });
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
      const allowed = col === 'videos' ? ['title', 'title_en', 'href', 'section']
        : col === 'qa' ? ['cat', 'cat_en', 'q', 'a', 'q_en', 'a_en']
        : col === 'cases' ? ['cat', 'sub', 'cat_en', 'sub_en', 'name', 'result', 'name_en', 'result_en']
        : col === 'media' ? ['theme', 'year', 'title', 'desc', 'url', 'img', 'caption', 'year_en', 'title_en', 'desc_en']
        : col === 'mediathemes' ? ['name', 'name_en', 'intro', 'intro_en']
        : col === 'quotes' ? ['cat', 'text', 'source', 'cat_en', 'text_en', 'source_en']
        : ['title', 'title_en', 'tag', 'tag_en', 'source', 'date', 'url'];
      for (const k of allowed) if (k in f) entry[k] = clean(f[k]);
      if (col === 'cases' && 'personal' in f) entry.personal = Boolean(f.personal);
      if (col === 'videos' && body.image) {
        const old = entry.cover;
        entry.cover = await uploadCover(String(entry.key), String(body.image), body.imageType as string);
        if (isBlobUrl(old)) { try { await del(old); } catch { /* ignore */ } }
      }
      if (col === 'media' && body.image) {
        const old = entry.img;
        entry.img = await uploadCover(String(entry.key), String(body.image), body.imageType as string);
        if (isBlobUrl(old)) { try { await del(old); } catch { /* ignore */ } }
      }
      await writeCol(col, items);
      return json({ ok: true, entry });
    }

    /* op: add */
    if (col === 'cases') {
      const name = clean(body.name);
      const result = clean(body.result);
      if (!name || !clean(body.cat)) return json({ error: '请填写分类和案件名称' }, 400);
      const entry = {
        key: String(Date.now()),
        cat: clean(body.cat), sub: clean(body.sub),
        cat_en: clean(body.cat_en), sub_en: clean(body.sub_en),
        name, result,
        name_en: clean(body.name_en), result_en: clean(body.result_en),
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
        name, name_en: clean(body.name_en),
        intro: clean(body.intro), intro_en: clean(body.intro_en),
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
        year_en: clean(body.year_en), title_en: clean(body.title_en), desc_en: clean(body.desc_en),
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
        cat_en: clean(body.cat_en), text_en: clean(body.text_en), source_en: clean(body.source_en),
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
        cat: clean(body.cat), cat_en: clean(body.cat_en), q, a,
        q_en: clean(body.q_en), a_en: clean(body.a_en),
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
        tag: clean(body.tag),
        tag_en: clean(body.tag_en),
        source: clean(body.source),
        date: clean(body.date),
        url: clean(body.url),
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
      cover,
      section: clean(body.section) || '专业内容',
    };
    await writeCol(col, [entry, ...items]);
    return json({ ok: true, entry });
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
}
