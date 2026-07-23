import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '武婕律师 · Wu Jie Law',
  description: '北京刑事辩护律师武婕，最高人民法院/司法部死刑复核法律援助律师，执业13年。',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;600;700&family=Noto+Serif+SC:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col">{children}</body>
    </html>
  )
}
