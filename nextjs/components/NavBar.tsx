'use client'

import { useTranslations } from 'next-intl'
import { usePathname } from 'next/navigation'
import { Link, useRouter } from '@/lib/i18n/navigation'
import { useState } from 'react'

const navLinks = [
  { key: 'home',         href: '/' },
  { key: 'about',        href: '/about' },
  { key: 'practice',     href: '/practice' },
  { key: 'publications', href: '/publications' },
  { key: 'videos',       href: '/videos' },
  { key: 'qa',           href: '/qa' },
  { key: 'contact',      href: '/contact' },
]

export default function NavBar({ locale }: { locale: string }) {
  const t = useTranslations('nav')
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/' || pathname === '/en'
    return pathname.includes(href)
  }

  const otherLocale = locale === 'zh' ? 'en' : 'zh'
  const langLabel   = locale === 'zh' ? 'EN' : '中文'

  const switchLang = () => {
    const currentPath = pathname
      .replace(/^\/en/, '')
      .replace(/^\/zh/, '')
      || '/'
    router.push(currentPath, { locale: otherLocale as 'zh' | 'en' })
  }

  return (
    <>
      <header
        className="sticky top-0 z-50 h-[72px] bg-[var(--color-navy-dark)] border-b border-white/7 shadow-[0_2px_20px_rgba(0,0,0,.25)]"
        style={{ '--header-h': '72px' } as React.CSSProperties}
      >
        <div className="max-w-[1140px] mx-auto px-8 h-full flex items-center justify-between gap-6">
          {/* Logo */}
          <Link href="/" className="flex flex-col leading-none gap-[3px]">
            <span className="font-serif text-[1.15rem] font-bold text-white tracking-[.05em]">
              {locale === 'zh' ? '武婕律师' : 'Wu Jie'}
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-stretch">
            {navLinks.map(({ key, href }) => (
              <div key={key} className="relative">
                <Link
                  href={href}
                  className={`flex items-center px-[.95rem] h-[72px] text-[.86rem] font-medium transition-colors duration-150
                    ${isActive(href)
                      ? 'text-white border-b-2 border-white/35 bg-white/5'
                      : 'text-white/78 hover:text-white hover:bg-white/5'
                    }`}
                >
                  {t(key)}
                </Link>
              </div>
            ))}
          </nav>

          {/* Right controls */}
          <div className="flex items-center gap-3 flex-shrink-0">
            <button
              onClick={switchLang}
              className="hidden lg:block border border-white/30 text-white/70 hover:text-white hover:bg-white/10 hover:border-white/60
                         px-[.85rem] py-[.32rem] rounded-[6px] text-[.78rem] font-semibold tracking-[.04em] transition-all duration-200"
            >
              {langLabel}
            </button>

            {/* Mobile hamburger */}
            <button
              className="lg:hidden flex flex-col gap-[5px] p-1"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <span className="block w-[22px] h-[2px] bg-white" />
              <span className="block w-[22px] h-[2px] bg-white" />
              <span className="block w-[22px] h-[2px] bg-white" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 bg-[var(--color-navy-dark)] z-[999] flex flex-col items-center justify-center gap-0">
          <button
            className="absolute top-6 right-6 text-white/50 text-[1.6rem] leading-none"
            onClick={() => setOpen(false)}
          >
            ✕
          </button>
          {navLinks.map(({ key, href }) => (
            <Link
              key={key}
              href={href}
              onClick={() => setOpen(false)}
              className="w-full text-center py-4 font-serif text-[1.3rem] text-white/85 border-b border-white/6 hover:bg-white/5 transition-colors"
            >
              {t(key)}
            </Link>
          ))}
          <button
            onClick={() => { switchLang(); setOpen(false) }}
            className="mt-6 bg-white/10 border border-white/25 text-white/80 px-6 py-2 rounded-[6px] text-[.9rem] font-semibold"
          >
            {langLabel}
          </button>
        </div>
      )}
    </>
  )
}
