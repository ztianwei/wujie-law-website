import { NextResponse } from 'next/server';
import { readCol, type ArticleEntry } from '@/lib/storage';

export const dynamic = 'force-dynamic';

/* 列表接口不下发正文（可能很大），只给 hasContent* 标记让前台决定链到站内详情页还是外链；
 * 后台编辑器需要正文时传 ?full=1 */
export async function GET(req: Request) {
  try {
    const items = await readCol<ArticleEntry>('articles');
    if (new URL(req.url).searchParams.get('full') === '1') {
      return NextResponse.json(items, { headers: { 'Cache-Control': 'no-store' } });
    }
    const slim = items.map(({ content, content_en, content_ja, ...rest }) => ({
      ...rest,
      hasContent: !!content,
      hasContent_en: !!content_en,
      hasContent_ja: !!content_ja,
    }));
    return NextResponse.json(slim, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return NextResponse.json([], { headers: { 'Cache-Control': 'no-store' } });
  }
}
