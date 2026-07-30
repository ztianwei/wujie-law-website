/* POST /api/submit — 前台表单提交（预约法律咨询 / 在线提问），公开接口。
 * 存入 consults 集合，管理后台「咨询预约」板块查看。 */
import { NextRequest, NextResponse } from 'next/server';
import { readCol, writeCol, type ConsultEntry } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const cap = (s: unknown, n: number) => String(s ?? '').trim().slice(0, n);

const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: '请求体必须是 JSON' }, 400);
  }

  const type = body.type === 'question' ? 'question' : 'consult';
  const name = cap(body.name, 50);
  const contact = cap(body.contact, 100);
  const msg = cap(body.msg, 3000);
  if (!msg) return json({ error: '内容不能为空' }, 400);
  if (!name && !contact) return json({ error: '请留下称呼或联系方式' }, 400);

  const entry: ConsultEntry = {
    key: String(Date.now()),
    type, name, contact, msg,
    ts: new Date().toISOString(),
    read: false,
  };
  const items = await readCol<ConsultEntry>('consults');
  /* 防刷：保留最近 500 条 */
  await writeCol('consults', [entry, ...items].slice(0, 500));
  return json({ ok: true });
}
