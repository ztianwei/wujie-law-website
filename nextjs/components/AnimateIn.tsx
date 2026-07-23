'use client'

import { useEffect, useRef, ReactNode } from 'react'

interface Props {
  children: ReactNode
  direction?: 'up' | 'left' | 'right'
  delay?: 1 | 2 | 3 | 4 | 5
  className?: string
}

export default function AnimateIn({ children, direction = 'up', delay, className = '' }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('in-view')
          obs.unobserve(el)
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -48px 0px' }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const animDir = direction === 'up' ? '' : direction
  return (
    <div
      ref={ref}
      data-anim={animDir || undefined}
      {...(delay ? { 'data-delay': String(delay) } : {})}
      className={className}
    >
      {children}
    </div>
  )
}
