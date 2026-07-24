// ════════════════════════════════════════════════════════════
// Wu Jie Law — Enhanced interactions v5
// ════════════════════════════════════════════════════════════

// ── Language toggle ───────────────────────────────────────────
const LANG_KEY = 'wujie-lang'
function applyLang(lang) {
  const html = document.documentElement
  html.classList.remove('lang-zh', 'lang-en')
  html.classList.add('lang-' + lang)
  localStorage.setItem(LANG_KEY, lang)
  document.querySelectorAll('.lang-toggle, .mobile-lang-toggle').forEach(btn => {
    btn.textContent = lang === 'zh' ? 'EN' : '中文'
  })
}
function toggleLang() {
  applyLang(document.documentElement.classList.contains('lang-en') ? 'zh' : 'en')
}
document.addEventListener('DOMContentLoaded', () => applyLang(localStorage.getItem(LANG_KEY) || 'zh'))

// ── Mobile nav ────────────────────────────────────────────────
const toggle    = document.querySelector('.nav-toggle')
const mobileNav = document.querySelector('.mobile-nav')
const mobileClose = document.querySelector('.mobile-nav-close')
if (toggle && mobileNav) {
  toggle.addEventListener('click', () => mobileNav.classList.add('open'))
  mobileClose?.addEventListener('click', () => mobileNav.classList.remove('open'))
  mobileNav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => mobileNav.classList.remove('open')))
}

// ── Active nav link ───────────────────────────────────────────
const path = window.location.pathname.split('/').pop() || 'index.html'
document.querySelectorAll('.nav-item > a').forEach(a => {
  const href = a.getAttribute('href')?.split('#')[0]
  if (href === path || (path === '' && href === 'index.html')) a.classList.add('active')
})

// ── About scroll-spy ─────────────────────────────────────────
const aboutSections = document.querySelectorAll('.about-section-block')
const sidebarLinks  = document.querySelectorAll('.section-nav a')
if (aboutSections.length && sidebarLinks.length) {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        sidebarLinks.forEach(l => l.classList.remove('active'))
        document.querySelector(`.section-nav a[href="#${e.target.id}"]`)?.classList.add('active')
      }
    })
  }, { rootMargin: '-20% 0px -60% 0px' })
  aboutSections.forEach(s => obs.observe(s))
}

// ── Tab switching ─────────────────────────────────────────────
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'))
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'))
    btn.classList.add('active')
    document.getElementById(btn.dataset.tab)?.classList.add('active')
  })
})

// ── Forms ─────────────────────────────────────────────────────
document.querySelectorAll('form.js-form').forEach(form => {
  form.addEventListener('submit', e => {
    e.preventDefault()
    const btn = form.querySelector('button[type=submit]')
    const msg = form.querySelector('.form-success')
    btn.disabled = true; btn.style.opacity = '0.6'
    if (msg) msg.style.display = 'block'
  })
})

// ════════════════════════════════════════════════════════════
// SCROLL & VISUAL EFFECTS
// ════════════════════════════════════════════════════════════

// ── 1. Scroll progress bar ────────────────────────────────────
const progressBar = document.createElement('div')
progressBar.className = 'scroll-progress'
document.body.prepend(progressBar)

window.addEventListener('scroll', () => {
  const max = document.documentElement.scrollHeight - innerHeight
  progressBar.style.width = (scrollY / max * 100) + '%'
}, { passive: true })

// ── 2. Scroll-triggered fade/slide animations ─────────────────
const animObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('in-view')
      animObs.unobserve(e.target)
    }
  })
}, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' })

document.querySelectorAll('[data-anim]').forEach(el => animObs.observe(el))

// Quote block line animation
const quoteBlock = document.querySelector('.quote-block')
if (quoteBlock) {
  const qObs = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { quoteBlock.classList.add('in-view'); qObs.disconnect() }
  }, { threshold: 0.3 })
  qObs.observe(quoteBlock)
}

// ── 3. Hero parallax ─────────────────────────────────────────
const heroInner = document.querySelector('.hero-inner')
if (heroInner) {
  let ticking = false
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        const s = scrollY
        if (s < innerHeight) {
          heroInner.style.transform = `translateY(${s * 0.11}px)`
          heroInner.style.opacity   = String(1 - (s / innerHeight) * 0.55)
        }
        ticking = false
      })
      ticking = true
    }
  }, { passive: true })
}

// Hero orb subtle mouse parallax
const orbs = document.querySelectorAll('.hero-orb')
if (orbs.length) {
  document.addEventListener('mousemove', e => {
    const cx = (e.clientX / innerWidth  - 0.5) * 20
    const cy = (e.clientY / innerHeight - 0.5) * 12
    orbs.forEach((orb, i) => {
      const factor = (i + 1) * 0.4
      orb.style.transform = `translate(${cx * factor}px, ${cy * factor}px)`
    })
  }, { passive: true })
}

// ── 4. Animated number counters ───────────────────────────────
function animateCount(el) {
  const raw    = el.dataset.target
  const suffix = el.dataset.suffix || ''
  const target = parseInt(raw, 10)
  const dur    = 1600
  let start    = null

  function step(ts) {
    if (!start) start = ts
    const p     = Math.min((ts - start) / dur, 1)
    const eased = 1 - Math.pow(1 - p, 4) // ease-out quartic — punchy
    const val   = Math.round(eased * target)
    el.textContent = val + suffix
    if (p < 1) {
      requestAnimationFrame(step)
    } else {
      // Pulse on completion
      el.style.transition = 'transform .15s ease, color .3s'
      el.style.transform  = 'scale(1.08)'
      el.closest('.trust-item')?.classList.add('counted')
      setTimeout(() => { el.style.transform = 'scale(1)' }, 150)
    }
  }
  requestAnimationFrame(step)
}

const counterObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting && e.target.dataset.target) {
      animateCount(e.target)
      counterObs.unobserve(e.target)
    }
  })
}, { threshold: 0.6 })

document.querySelectorAll('[data-target]').forEach(el => counterObs.observe(el))

// ── 5. Practice card 3D tilt + spotlight ─────────────────────
document.querySelectorAll('.practice-card').forEach(card => {
  let raf = null

  card.addEventListener('mousemove', e => {
    if (raf) cancelAnimationFrame(raf)
    raf = requestAnimationFrame(() => {
      const rect = card.getBoundingClientRect()
      const x = (e.clientX - rect.left) / rect.width
      const y = (e.clientY - rect.top)  / rect.height
      const dx = (x - 0.5) * 10  // ±5deg
      const dy = (y - 0.5) * -10

      card.style.transform  = `perspective(700px) rotateX(${dy}deg) rotateY(${dx}deg) translateY(-4px) scale(1.01)`
      card.style.transition = 'none'
      // spotlight
      card.style.setProperty('--cx', `${x * 100}%`)
      card.style.setProperty('--cy', `${y * 100}%`)
    })
  })

  card.addEventListener('mouseleave', () => {
    if (raf) cancelAnimationFrame(raf)
    card.style.transition = 'transform .5s cubic-bezier(.16,1,.3,1), border-color .2s, box-shadow .3s'
    card.style.transform  = ''
  })
})

// ── 6. Magnetic buttons ──────────────────────────────────────
document.querySelectorAll('.magnetic').forEach(el => {
  const btn = el.querySelector('.btn') || el
  const strength = 0.35

  el.addEventListener('mousemove', e => {
    const rect = el.getBoundingClientRect()
    const dx = (e.clientX - rect.left - rect.width  / 2) * strength
    const dy = (e.clientY - rect.top  - rect.height / 2) * strength
    btn.style.transition = 'transform .1s ease'
    btn.style.transform  = `translate(${dx}px, ${dy}px)`
  })

  el.addEventListener('mouseleave', () => {
    btn.style.transition = 'transform .4s cubic-bezier(.16,1,.3,1)'
    btn.style.transform  = ''
  })
})

// ── 7. Preview card shimmer on hover ─────────────────────────
document.querySelectorAll('.preview-card').forEach(card => {
  card.addEventListener('mousemove', e => {
    const rect = card.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width)  * 100
    const y = ((e.clientY - rect.top)  / rect.height) * 100
    card.style.background = `radial-gradient(circle at ${x}% ${y}%, #fff 0%, var(--ivory, #fdfaf5) 100%)`
  })
  card.addEventListener('mouseleave', () => { card.style.background = '' })
})

// ── 8. Video card play button pulse ──────────────────────────
document.querySelectorAll('.video-card').forEach(card => {
  const play = card.querySelector('.video-play')
  if (!play) return
  card.addEventListener('mouseenter', () => {
    play.style.animation = 'playPulse .6s ease infinite alternate'
  })
  card.addEventListener('mouseleave', () => { play.style.animation = '' })
})

// Inject pulse keyframes once
if (!document.getElementById('kf-play-pulse')) {
  const style = document.createElement('style')
  style.id = 'kf-play-pulse'
  style.textContent = `
    @keyframes playPulse {
      from { box-shadow: 0 0 0 0 rgba(196,154,44,.5); }
      to   { box-shadow: 0 0 0 12px rgba(196,154,44,0); }
    }
  `
  document.head.appendChild(style)
}
