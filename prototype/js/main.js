// ════════════════════════════════════════════════════════════
// Wu Jie Law — Apple-style scroll animation engine
// ════════════════════════════════════════════════════════════

// ── Utilities ─────────────────────────────────────────────────
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const lerp  = (a, b, t) => a + (b - a) * t
const easeOut  = t => 1 - Math.pow(1 - t, 3)
const easeInOut = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2
// Map a value from one range to another, clamped
const map = (v, i0, i1, o0, o1) => o0 + clamp((v-i0)/(i1-i0),0,1) * (o1-o0)

// ── Language toggle ───────────────────────────────────────────
const LANG_KEY = 'wujie-lang'
function applyLang(lang) {
  document.documentElement.classList.remove('lang-zh','lang-en')
  document.documentElement.classList.add('lang-'+lang)
  localStorage.setItem(LANG_KEY, lang)
  document.querySelectorAll('.lang-toggle,.mobile-lang-toggle').forEach(b => {
    b.textContent = lang==='zh' ? 'EN' : '中文'
  })
  // Re-split hero tagline when language changes
  splitHeroTagline()
}
function toggleLang() {
  applyLang(document.documentElement.classList.contains('lang-en') ? 'zh' : 'en')
}

// ── Mobile nav ────────────────────────────────────────────────
const toggle    = document.querySelector('.nav-toggle')
const mobileNav = document.querySelector('.mobile-nav')
const mobileClose = document.querySelector('.mobile-nav-close')
if (toggle && mobileNav) {
  toggle.addEventListener('click', () => mobileNav.classList.add('open'))
  mobileClose?.addEventListener('click', () => mobileNav.classList.remove('open'))
  mobileNav.querySelectorAll('a').forEach(a =>
    a.addEventListener('click', () => mobileNav.classList.remove('open')))
}

// ── Active nav ────────────────────────────────────────────────
const path = window.location.pathname.split('/').pop() || 'index.html'
document.querySelectorAll('.nav-item > a').forEach(a => {
  const href = a.getAttribute('href')?.split('#')[0]
  if (href === path || (path==='' && href==='index.html')) a.classList.add('active')
})

// ── Tabs ──────────────────────────────────────────────────────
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
    btn.disabled = true; btn.style.opacity = '.6'
    if (msg) msg.style.display = 'block'
  })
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

// ════════════════════════════════════════════════════════════
// APPLE-STYLE SCROLL ANIMATION ENGINE
// ════════════════════════════════════════════════════════════

// ── 1. Split hero tagline into word/char units ────────────────
function splitHeroTagline() {
  const tagline = document.getElementById('h-tagline')
  if (!tagline) return

  tagline.querySelectorAll('span').forEach(span => {
    const isZh  = span.classList.contains('zh-text')
    const text  = span.textContent
    // Remove any previously split spans
    if (span.querySelector('.hw')) {
      span.innerHTML = text
      return
    }
    // Split Chinese by character, English by word
    const parts = isZh ? [...text] : text.split(/(\s+)/)
    span.innerHTML = parts.map(p => {
      if (/^\s+$/.test(p)) return p // preserve whitespace in English
      return `<span class="hw" aria-hidden="false">${p}</span>`
    }).join('')
  })
}

// ── 2. Hero scroll scene ──────────────────────────────────────
function heroScrollScene() {
  const scene   = document.getElementById('hero-scene')
  if (!scene) return

  const overline = document.getElementById('h-overline')
  const name    = document.getElementById('h-name')
  const tagline = document.getElementById('h-tagline')
  const sub     = document.getElementById('h-sub')
  const actions = document.getElementById('h-actions')
  const mask    = scene.querySelector('.hero-exit-mask')
  const orbs    = scene.querySelectorAll('.hero-orb')

  // Hide sub/actions/overline initially (JS reveals them)
  if (sub)     { sub.style.opacity     = '0'; sub.style.transform     = 'translateY(24px)' }
  if (actions) { actions.style.opacity = '0'; actions.style.transform = 'translateY(24px)' }
  if (overline){ overline.style.opacity= '0'; overline.style.transform= 'translateY(12px)' }

  let raf = null

  function update() {
    const scrollY   = window.scrollY
    const sceneTop  = scene.offsetTop
    const sceneH    = scene.offsetHeight
    const viewH     = window.innerHeight
    const travel    = sceneH - viewH   // total "animation scroll distance"
    const p         = clamp((scrollY - sceneTop) / travel, 0, 1)

    // Phase guide:
    // 0.00 → 0.15  Overline fades in, name already visible
    // 0.10 → 0.45  Words cascade in one by one
    // 0.30 → 0.55  Sub + CTA buttons fade in
    // 0.55 → 1.00  Everything exits upward dramatically

    // ─ Overline ─
    if (overline) {
      const alpha = map(p, 0, 0.12, 0, 1) * map(p, 0.55, 0.72, 1, 0)
      overline.style.opacity   = String(alpha)
      overline.style.transform = `translateY(${map(p, 0, 0.12, 14, 0) + map(p, 0.55, 0.8, 0, -36)}px)`
    }

    // ─ Name ─
    if (name) {
      const exitP = easeInOut(map(p, 0.6, 0.92, 0, 1))
      name.style.opacity   = String(1 - exitP * 0.95)
      name.style.transform = `translateY(${-exitP * 80}px) scale(${1 - exitP * 0.05})`
    }

    // ─ Words: stagger cascade in, then exit ─
    const words = tagline?.querySelectorAll('.hw') || []
    const n = words.length || 1
    words.forEach((w, i) => {
      const inStart  = map(i, 0, n-1, 0.08, 0.38)
      const inEnd    = inStart + 0.14
      const inP      = easeOut(map(p, inStart, inEnd, 0, 1))
      const outP     = easeInOut(map(p, 0.62, 0.88, 0, 1))
      const alpha    = clamp(inP - outP * 0.9, 0, 1)
      const ty       = (1-inP)*30 + outP*-55
      const blur     = (1-inP)*6 + outP*4
      w.style.opacity   = String(alpha)
      w.style.transform = `translateY(${ty}px)`
      w.style.filter    = `blur(${blur}px)`
    })

    // ─ Sub + Actions ─
    ;[{el:sub, d:0}, {el:actions, d:0.06}].forEach(({el, d}) => {
      if (!el) return
      const inP  = easeOut(map(p, 0.32+d, 0.50+d, 0, 1))
      const outP = easeInOut(map(p, 0.66, 0.88, 0, 1))
      el.style.opacity   = String(clamp(inP - outP, 0, 1))
      el.style.transform = `translateY(${(1-inP)*26 + outP*-44}px)`
    })

    // ─ Exit mask: slides up to "wipe" hero clean ─
    if (mask) {
      const maskP = easeInOut(map(p, 0.80, 1, 0, 1))
      mask.style.transform = `translateY(${(1-maskP)*100}%)`
      mask.style.opacity   = String(maskP)
    }

    // ─ Orbs: subtle drift on scroll ─
    orbs.forEach((orb, i) => {
      const drift = p * (i % 2 === 0 ? -60 : 40)
      orb.style.transform = `translate3d(0, ${drift}px, 0) scale(${1 + p * 0.1})`
    })
  }

  window.addEventListener('scroll', () => {
    if (!raf) raf = requestAnimationFrame(() => { update(); raf = null })
  }, { passive: true })

  update()
}

// ── 3. Quote scroll scene ─────────────────────────────────────
function quoteScrollScene() {
  const scene = document.getElementById('quote-scene')
  if (!scene) return

  const mains  = scene.querySelectorAll('.quote-main')
  const attr   = scene.querySelector('.quote-attr')
  const line   = scene.querySelector('.quote-block::after') // CSS handles this

  // Split quote text into words for stagger
  mains.forEach(el => {
    if (el.querySelector('.hw')) return
    const text = el.innerHTML
    // Wrap text nodes in spans while preserving <em>
    el.innerHTML = el.innerHTML.replace(/([^\s<>]+)/g, '<span class="hw">$1</span>')
  })

  let raf = null
  function update() {
    const scrollY  = window.scrollY
    const top      = scene.offsetTop
    const H        = scene.offsetHeight
    const viewH    = window.innerHeight
    const travel   = H - viewH
    const p        = clamp((scrollY - top) / travel, 0, 1)

    // Words fade in from p=0→0.5, hold, then exit at p=0.7→1
    const allWords = scene.querySelectorAll('.hw')
    const n = allWords.length || 1
    allWords.forEach((w, i) => {
      const inStart = map(i, 0, n-1, 0, 0.42)
      const inP  = easeOut(map(p, inStart, inStart + 0.18, 0, 1))
      const outP = easeInOut(map(p, 0.7, 0.95, 0, 1))
      w.style.opacity   = String(clamp(inP - outP, 0, 1))
      w.style.transform = `translateY(${(1-inP)*20 + outP*-30}px)`
      w.style.filter    = `blur(${(1-inP)*4}px)`
    })

    if (attr) {
      const inP  = easeOut(map(p, 0.45, 0.60, 0, 1))
      const outP = easeInOut(map(p, 0.72, 0.95, 0, 1))
      attr.style.opacity   = String(clamp(inP - outP, 0, 1))
      attr.style.transform = `translateY(${(1-inP)*16 + outP*-24}px)`
    }
  }

  window.addEventListener('scroll', () => {
    if (!raf) raf = requestAnimationFrame(() => { update(); raf = null })
  }, { passive: true })

  update()
}

// ── 4. Scroll-driven section reveals ─────────────────────────
// More fluid than IntersectionObserver — progress is continuous
function sectionScrollReveals() {
  const items = [
    ...document.querySelectorAll('[data-scroll-fade]'),
    ...document.querySelectorAll('[data-scroll-slide-left]'),
    ...document.querySelectorAll('[data-scroll-slide-right]'),
  ]
  if (!items.length) return

  const types = {
    '[data-scroll-fade]':        { x:0,   y:60,  s:0.95 },
    '[data-scroll-slide-left]':  { x:-70, y:0,   s:0.97 },
    '[data-scroll-slide-right]': { x:70,  y:0,   s:0.97 },
  }

  // Read initial state from attribute
  items.forEach(el => {
    let dx=0, dy=60, ds=0.95
    if (el.hasAttribute('data-scroll-slide-left'))  { dx=-70; dy=0; ds=0.97 }
    if (el.hasAttribute('data-scroll-slide-right')) { dx=70;  dy=0; ds=0.97 }
    el._sc = { dx, dy, ds, done: false }
    el.style.opacity   = '0'
    el.style.transform = `translate(${dx}px, ${dy}px) scale(${ds})`
    el.style.willChange = 'opacity, transform'
    el.style.transition = 'none'
  })

  let raf = null
  function update() {
    const viewH = window.innerHeight
    items.forEach(el => {
      if (el._sc.done) return
      const rect  = el.getBoundingClientRect()
      const raw   = (viewH - rect.top) / (viewH * 0.65)
      const p     = easeOut(clamp(raw, 0, 1))
      const {dx, dy, ds} = el._sc
      el.style.opacity   = String(p)
      el.style.transform = `translate(${dx*(1-p)}px, ${dy*(1-p)}px) scale(${ds + (1-ds)*p})`
      if (p >= 0.999) {
        el.style.opacity = '1'; el.style.transform = 'none'
        el._sc.done = true
      }
    })
  }

  window.addEventListener('scroll', () => {
    if (!raf) raf = requestAnimationFrame(() => { update(); raf = null })
  }, { passive: true })
  update()
}

// ── 5. Practice cards continuous scroll reveal ────────────────
function practiceCardReveal() {
  const cards = document.querySelectorAll('.practice-card[data-sc]')
  if (!cards.length) return

  let raf = null
  function update() {
    const viewH = window.innerHeight
    cards.forEach((card, i) => {
      if (card._done) return
      const rect = card.getBoundingClientRect()
      const p    = easeOut(clamp((viewH - rect.top + i * -20) / (viewH * 0.55), 0, 1))
      card.style.opacity   = String(p)
      card.style.transform = `translateY(${(1-p)*80}px) scale(${0.92 + p*0.08})`
      if (p >= 0.999) {
        card.style.opacity = '1'; card.style.transform = ''
        card._done = true
      }
    })
  }

  window.addEventListener('scroll', () => {
    if (!raf) raf = requestAnimationFrame(() => { update(); raf = null })
  }, { passive: true })
  update()
}

// ── 6. Scroll progress bar ────────────────────────────────────
const progressBar = document.createElement('div')
progressBar.className = 'scroll-progress'
document.body.prepend(progressBar)

window.addEventListener('scroll', () => {
  const max = document.documentElement.scrollHeight - innerHeight
  progressBar.style.width = (scrollY / max * 100) + '%'
}, { passive: true })

// ── 7. Animated number counters ───────────────────────────────
function animateCount(el) {
  const target = parseInt(el.dataset.target, 10)
  const suffix = el.dataset.suffix || ''
  const dur    = 1800
  let start    = null
  function step(ts) {
    if (!start) start = ts
    const p   = clamp((ts - start) / dur, 0, 1)
    const ep  = easeOut(easeOut(p)) // double ease = very dramatic finish
    el.textContent = Math.round(ep * target) + suffix
    if (p < 1) { requestAnimationFrame(step) }
    else {
      el.animate([
        { transform: 'scale(1)' },
        { transform: 'scale(1.12)' },
        { transform: 'scale(1)' }
      ], { duration: 280, easing: 'ease-out' })
      el.closest('.trust-item')?.classList.add('counted')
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
}, { threshold: 0.7 })
document.querySelectorAll('[data-target]').forEach(el => counterObs.observe(el))

// ── 8. 3D card tilt + spotlight ──────────────────────────────
document.querySelectorAll('.practice-card').forEach(card => {
  let raf = null
  card.addEventListener('mousemove', e => {
    if (raf) cancelAnimationFrame(raf)
    raf = requestAnimationFrame(() => {
      const r = card.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width
      const y = (e.clientY - r.top)  / r.height
      card.style.transform  = `perspective(700px) rotateX(${(y-.5)*-10}deg) rotateY(${(x-.5)*10}deg) translateY(-4px) scale(1.02)`
      card.style.transition = 'none'
      card.style.setProperty('--cx', `${x*100}%`)
      card.style.setProperty('--cy', `${y*100}%`)
    })
  })
  card.addEventListener('mouseleave', () => {
    cancelAnimationFrame(raf)
    card.style.transition = 'transform .5s cubic-bezier(.16,1,.3,1), border-color .2s, box-shadow .3s'
    card.style.transform  = ''
  })
})

// ── 9. Magnetic buttons ──────────────────────────────────────
document.querySelectorAll('.magnetic').forEach(wrap => {
  const btn = wrap.querySelector('.btn') || wrap
  wrap.addEventListener('mousemove', e => {
    const r = wrap.getBoundingClientRect()
    const dx = (e.clientX - r.left - r.width/2)  * 0.38
    const dy = (e.clientY - r.top  - r.height/2) * 0.38
    btn.style.transition = 'transform .1s ease'
    btn.style.transform  = `translate(${dx}px, ${dy}px)`
  })
  wrap.addEventListener('mouseleave', () => {
    btn.style.transition = 'transform .4s cubic-bezier(.16,1,.3,1)'
    btn.style.transform  = ''
  })
})

// ── 10. Video play pulse ──────────────────────────────────────
document.querySelectorAll('.video-card').forEach(card => {
  const play = card.querySelector('.video-play')
  if (!play) return
  card.addEventListener('mouseenter', () => {
    play.style.animation = 'playPulse .7s ease infinite alternate'
  })
  card.addEventListener('mouseleave', () => { play.style.animation = '' })
})

// Inject @keyframes once
if (!document.getElementById('kf-play')) {
  const s = document.createElement('style')
  s.id = 'kf-play'
  s.textContent = `@keyframes playPulse{from{box-shadow:0 0 0 0 rgba(196,154,44,.5)}to{box-shadow:0 0 0 14px rgba(196,154,44,0)}}`
  document.head.appendChild(s)
}

// ── 11. Hero orb mouse parallax ───────────────────────────────
const heroOrbs = document.querySelectorAll('.hero-orb')
if (heroOrbs.length) {
  document.addEventListener('mousemove', e => {
    const cx = (e.clientX/innerWidth  - .5) * 22
    const cy = (e.clientY/innerHeight - .5) * 14
    heroOrbs.forEach((o, i) => {
      const f = (i+1) * .38
      o.style.transform = `translate(${cx*f}px, ${cy*f}px)`
    })
  }, { passive: true })
}

// ── Init all scenes ───────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Language
  applyLang(localStorage.getItem(LANG_KEY) || 'zh')

  // Split hero tagline AFTER language is applied
  splitHeroTagline()

  // Start scroll scenes
  heroScrollScene()
  quoteScrollScene()
  sectionScrollReveals()
  practiceCardReveal()
})
