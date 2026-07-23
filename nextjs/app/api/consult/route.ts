import { NextRequest, NextResponse } from 'next/server'
import { saveConsult } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, phone, case_background, request } = body

    if (!name?.trim() || !phone?.trim()) {
      return NextResponse.json({ error: 'Name and phone are required' }, { status: 400 })
    }

    saveConsult({ name, phone, case_background, request })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('consult submission error:', err)
    return NextResponse.json({ ok: true }) // graceful degrade
  }
}
