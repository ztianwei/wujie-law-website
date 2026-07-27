/* POST /api/manage — 管理端：法律视界 / 文章观点 的增删改查（密码校验）
 * body: { pass, col: 'videos'|'articles', op, ...payload }
 * ops: auth | add | update | del | move | import
 */
import { put, del } from '@vercel/blob';
import { readCol, writeCol } from './_blob.js';

const LINK_RE = /https?:\/\/(?:v\.douyin\.com|www\.douyin\.com)\/[^\s，,、】一-鿿]+/;

function cleanTitle(s) {
  return (s || '').replace(/#\s*[^#\s]+/g, '').replace(/\s+/g, ' ').trim();
}

/* 分享文本里【…的作品】与链接之间的部分即标题 */
function parseShareTitle(text) {
  const m = text.match(/】([^]*?)https?:\/\//);
  return cleanTitle(m ? m[1] : '');
}

async function resolveId(link) {
  let m = link.match(/douyin\.com\/video\/(\d+)/);
  if (m) return m[1];
  try {
    const r = await fetch(link, { redirect: 'manual' });
    m = (r.headers.get('location') || '').match(/video\/(\d+)/);
    if (m) return m[1];
  } catch { /* 短链解析失败不阻塞 */ }
  return null;
}

function isBlobUrl(u) {
  return typeof u === 'string' && u.includes('.blob.vercel-storage.com/');
}

async function uploadCover(key, image, imageType) {
  const b64 = String(image).replace(/^data:[^;]+;base64,/, '');
  const buf = Buffer.from(b64, 'base64');
  if (buf.length > 5 * 1024 * 1024) throw new Error('图片过大（>5MB）');
  /* 文件名带时间戳，避免同名覆盖被边缘缓存 */
  const blob = await put(`manual/covers/${key}-${Date.now()}.jpg`, buf, {
    access: 'public',
    addRandomSuffix: false,
    contentType: imageType || 'image/jpeg',
  });
  return blob.url;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  const body = req.body || {};
  if (!process.env.ADMIN_PASS || body.pass !== process.env.ADMIN_PASS) {
    return res.status(401).json({ error: '密码错误' });
  }
  const op = body.op || 'add';
  if (op === 'auth') return res.status(200).json({ ok: true });

  const col = ['articles', 'qa'].includes(body.col) ? body.col : 'videos';

  try {
    let items = await readCol(col);

    if (op === 'import') {
      if (!Array.isArray(body.items)) return res.status(400).json({ error: 'items 必须是数组' });
      await writeCol(col, body.items);
      return res.status(200).json({ ok: true, count: body.items.length });
    }

    if (op === 'del') {
      const entry = items.find((v) => v.key === body.key);
      if (!entry) return res.status(404).json({ error: '未找到该条目' });
      await writeCol(col, items.filter((v) => v.key !== body.key));
      if (isBlobUrl(entry.cover)) { try { await del(entry.cover); } catch { /* ignore */ } }
      return res.status(200).json({ ok: true });
    }

    if (op === 'move') {
      const i = items.findIndex((v) => v.key === body.key);
      if (i < 0) return res.status(404).json({ error: '未找到该条目' });
      let j = body.dir === 'up' ? i - 1 : body.dir === 'down' ? i + 1 : body.dir === 'top' ? 0 : i;
      j = Math.max(0, Math.min(items.length - 1, j));
      if (j !== i) {
        const [e] = items.splice(i, 1);
        items.splice(j, 0, e);
        await writeCol(col, items);
      }
      return res.status(200).json({ ok: true });
    }

    if (op === 'update') {
      const entry = items.find((v) => v.key === body.key);
      if (!entry) return res.status(404).json({ error: '未找到该条目' });
      const f = body.fields || {};
      const allowed = col === 'videos' ? ['title', 'href']
        : col === 'qa' ? ['cat', 'q', 'a', 'q_en', 'a_en']
        : ['title', 'title_en', 'tag', 'source', 'date', 'url'];
      for (const k of allowed) if (k in f) entry[k] = String(f[k] || '').trim();
      if (col === 'videos' && body.image) {
        const old = entry.cover;
        entry.cover = await uploadCover(entry.key, body.image, body.imageType);
        if (isBlobUrl(old)) { try { await del(old); } catch { /* ignore */ } }
      }
      await writeCol(col, items);
      return res.status(200).json({ ok: true, entry });
    }

    /* op: add */
    if (col === 'qa') {
      const q = String(body.q || '').trim();
      const a = String(body.a || '').trim();
      if (!q || !a) return res.status(400).json({ error: '请填写问题和回答' });
      const entry = {
        key: String(Date.now()),
        cat: String(body.cat || '').trim(),
        q, a,
        q_en: String(body.q_en || '').trim(),
        a_en: String(body.a_en || '').trim(),
      };
      await writeCol(col, [entry, ...items]);
      return res.status(200).json({ ok: true, entry });
    }
    if (col === 'articles') {
      const title = String(body.title || '').trim();
      if (!title) return res.status(400).json({ error: '请填写标题' });
      const entry = {
        key: String(Date.now()),
        title,
        title_en: String(body.title_en || '').trim(),
        tag: String(body.tag || '').trim(),
        source: String(body.source || '').trim(),
        date: String(body.date || '').trim(),
        url: String(body.url || '').trim(),
      };
      await writeCol(col, [entry, ...items]);
      return res.status(200).json({ ok: true, entry });
    }

    /* videos add */
    const shareText = String(body.shareText || '');
    const linkMatch = shareText.match(LINK_RE);
    if (!linkMatch) return res.status(400).json({ error: '未在分享文本中找到抖音链接' });
    const link = linkMatch[0].replace(/[)）.。;；'"]+$/, '');
    const title = cleanTitle(body.title) || parseShareTitle(shareText);
    if (!title) return res.status(400).json({ error: '未解析出标题，请手动填写标题' });
    const id = await resolveId(link);
    const key = id || String(Date.now());
    if (id && items.some((v) => v.id === id)) return res.status(409).json({ error: '该视频已存在' });
    if (!body.image) return res.status(400).json({ error: '请上传封面图片' });
    const cover = await uploadCover(key, body.image, body.imageType);
    const entry = { key, id, href: id ? `https://www.douyin.com/video/${id}` : link, title, cover };
    await writeCol(col, [entry, ...items]);
    return res.status(200).json({ ok: true, entry });
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) });
  }
}
