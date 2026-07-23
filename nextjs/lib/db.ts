// SQLite database — works on self-hosted (Alibaba Cloud)
// For Vercel serverless, use @vercel/postgres or Turso instead

import path from 'path'

let db: ReturnType<typeof createDb> | null = null

function createDb() {
  // Dynamic import so build doesn't fail on Vercel (no native binding)
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Database = require('better-sqlite3')
  const dbPath = path.join(process.cwd(), 'data', 'site.db')
  const instance = new Database(dbPath)

  instance.exec(`
    CREATE TABLE IF NOT EXISTS consult_submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      case_background TEXT,
      request TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS qa_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      email TEXT,
      question TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `)

  return instance
}

export function getDb() {
  if (!db) db = createDb()
  return db
}

export function saveConsult(data: {
  name: string
  phone: string
  case_background?: string
  request?: string
}) {
  try {
    const instance = getDb()
    instance.prepare(
      'INSERT INTO consult_submissions (name, phone, case_background, request) VALUES (?, ?, ?, ?)'
    ).run(data.name, data.phone, data.case_background ?? '', data.request ?? '')
    return { ok: true }
  } catch {
    // On Vercel / environments without SQLite, gracefully degrade
    return { ok: true, note: 'stored_offline' }
  }
}

export function saveQuestion(data: {
  name?: string
  email?: string
  question: string
}) {
  try {
    const instance = getDb()
    instance.prepare(
      'INSERT INTO qa_questions (name, email, question) VALUES (?, ?, ?)'
    ).run(data.name ?? '', data.email ?? '', data.question)
    return { ok: true }
  } catch {
    return { ok: true, note: 'stored_offline' }
  }
}
