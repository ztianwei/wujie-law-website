import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'

// ── Types ─────────────────────────────────────────────────────

export interface Video {
  id: string
  title: string
  url: string
  cover?: string
  date?: string
  series?: string
}

export interface Article {
  slug: string
  title: string
  date: string
  summary?: string
  coverImage?: string
  sourceUrl?: string
  platform?: string
}

export interface QA {
  slug: string
  question: string
  questionEn?: string
  answer: string
  answerEn?: string
  date: string
  from?: string
}

// ── Videos ────────────────────────────────────────────────────

export async function getVideos(): Promise<Video[]> {
  try {
    const filePath = path.join(process.cwd(), 'data', 'douyin-videos.json')
    const raw = fs.readFileSync(filePath, 'utf-8')
    return JSON.parse(raw) as Video[]
  } catch {
    return []
  }
}

export async function getVideoSeries(): Promise<Record<string, Video[]>> {
  const videos = await getVideos()
  const grouped: Record<string, Video[]> = {}
  for (const v of videos) {
    const key = v.series || '综合'
    if (!grouped[key]) grouped[key] = []
    grouped[key].push(v)
  }
  return grouped
}

// ── Articles ─────────────────────────────────────────────────

const articlesDir = path.join(process.cwd(), 'content', 'articles')

export async function getArticles(): Promise<Article[]> {
  if (!fs.existsSync(articlesDir)) return []
  const files = fs.readdirSync(articlesDir).filter(f => f.endsWith('.md'))
  const articles = files.map(filename => {
    const raw = fs.readFileSync(path.join(articlesDir, filename), 'utf-8')
    const { data } = matter(raw)
    return {
      slug: filename.replace(/\.md$/, ''),
      title: data.title || filename,
      date: data.date || '',
      summary: data.summary,
      coverImage: data.coverImage,
      sourceUrl: data.sourceUrl,
      platform: data.platform,
    } satisfies Article
  })
  return articles.sort((a, b) => b.date.localeCompare(a.date))
}

export async function getArticle(slug: string) {
  const filePath = path.join(articlesDir, `${slug}.md`)
  if (!fs.existsSync(filePath)) return null
  const raw = fs.readFileSync(filePath, 'utf-8')
  const { data, content } = matter(raw)
  return { meta: data as Article, content }
}

// ── Published Q&As ────────────────────────────────────────────

const qaDir = path.join(process.cwd(), 'content', 'qa')

export async function getPublishedQAs(): Promise<QA[]> {
  if (!fs.existsSync(qaDir)) return []
  const files = fs.readdirSync(qaDir).filter(f => f.endsWith('.md'))
  const qas = files.map(filename => {
    const raw = fs.readFileSync(path.join(qaDir, filename), 'utf-8')
    const { data, content } = matter(raw)
    return {
      slug: filename.replace(/\.md$/, ''),
      question: data.question || '',
      questionEn: data.questionEn,
      answer: content.trim(),
      answerEn: data.answerEn,
      date: data.date || '',
      from: data.from,
    } satisfies QA
  })
  return qas.sort((a, b) => b.date.localeCompare(a.date))
}
