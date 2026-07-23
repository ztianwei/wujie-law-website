import { NextRequest, NextResponse } from 'next/server'
import { saveQuestion } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, email, question } = body

    if (!question?.trim()) {
      return NextResponse.json({ error: 'Question is required' }, { status: 400 })
    }

    saveQuestion({ name, email, question })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('question submission error:', err)
    return NextResponse.json({ ok: true })
  }
}
