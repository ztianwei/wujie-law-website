import { NextResponse } from 'next/server';
import { readCol } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json(await readCol('mediathemes'), {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return NextResponse.json([], { headers: { 'Cache-Control': 'no-store' } });
  }
}
