/* 内容集合存取（下划线前缀文件不会成为 API 端点）
 * 设计：每个集合（videos / articles）一个索引文件，文件名带时间戳版本号
 * （idx/<col>-<ts>.json），写入永不覆盖旧文件 → 绕开 Blob 同名覆盖的
 * 边缘缓存延迟；读取时取最新版本，写入成功后清理旧版本。 */
import { put, list, del } from '@vercel/blob';

const COLS = ['videos', 'articles', 'qa'];

function assertCol(col) {
  if (!COLS.includes(col)) throw new Error('unknown collection: ' + col);
}

async function latestIndexBlob(col) {
  const { blobs } = await list({ prefix: `idx/${col}-` });
  if (!blobs.length) return null;
  return blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt))[0];
}

export async function readCol(col) {
  assertCol(col);
  const b = await latestIndexBlob(col);
  if (!b) return [];
  const r = await fetch(`${b.url}?t=${Date.now()}`, { cache: 'no-store' });
  if (!r.ok) return [];
  return r.json();
}

export async function writeCol(col, items) {
  assertCol(col);
  await put(`idx/${col}-${Date.now()}.json`, JSON.stringify(items), {
    access: 'public',
    addRandomSuffix: false,
    contentType: 'application/json',
  });
  /* 清理旧版本（保留最新 1 份），失败不影响主流程 */
  try {
    const { blobs } = await list({ prefix: `idx/${col}-` });
    const sorted = blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
    await Promise.all(sorted.slice(1).map((b) => del(b.url).catch(() => {})));
  } catch { /* ignore */ }
}
