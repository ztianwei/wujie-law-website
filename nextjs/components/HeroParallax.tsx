'use client'

import { useEffect, useRef } from 'react'

export default function HeroParallax({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let ticking = false
    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          if (ref.current) {
            const s = window.scrollY
            if (s < window.innerHeight) {
              ref.current.style.transform = `translateY(${s * 0.12}px)`
              ref.current.style.opacity   = String(1 - (s / window.innerHeight) * 0.6)
            }
          }
          ticking = false
        })
        ticking = true
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return <div ref={ref} className="hero-parallax">{children}</div>
}
