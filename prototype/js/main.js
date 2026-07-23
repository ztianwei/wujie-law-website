// ── Language toggle ───────────────────────────────────────────
const LANG_KEY = 'wujie-lang';

function applyLang(lang) {
  const html = document.documentElement;
  html.classList.remove('lang-zh', 'lang-en');
  html.classList.add('lang-' + lang);
  localStorage.setItem(LANG_KEY, lang);
  document.querySelectorAll('.lang-toggle, .mobile-lang-toggle').forEach(btn => {
    btn.textContent = lang === 'zh' ? 'EN' : '中文';
    btn.setAttribute('aria-label', lang === 'zh' ? 'Switch to English' : '切换到中文');
  });
}

function toggleLang() {
  const current = document.documentElement.classList.contains('lang-en') ? 'en' : 'zh';
  applyLang(current === 'zh' ? 'en' : 'zh');
}

document.addEventListener('DOMContentLoaded', () => {
  const saved = localStorage.getItem(LANG_KEY) || 'zh';
  applyLang(saved);
});

// ── Mobile nav ────────────────────────────────────────────────
const toggle    = document.querySelector('.nav-toggle');
const mobileNav = document.querySelector('.mobile-nav');
const mobileClose = document.querySelector('.mobile-nav-close');
if (toggle && mobileNav) {
  toggle.addEventListener('click', () => mobileNav.classList.add('open'));
  mobileClose?.addEventListener('click', () => mobileNav.classList.remove('open'));
  mobileNav.querySelectorAll('a').forEach(a =>
    a.addEventListener('click', () => mobileNav.classList.remove('open'))
  );
}

// ── Active nav link ───────────────────────────────────────────
const path = window.location.pathname.split('/').pop() || 'index.html';
document.querySelectorAll('.nav-item > a').forEach(a => {
  const href = a.getAttribute('href')?.split('#')[0];
  if (href === path || (path === '' && href === 'index.html')) a.classList.add('active');
});

// ── About scroll-spy ─────────────────────────────────────────
const aboutSections = document.querySelectorAll('.about-section-block');
const sidebarLinks  = document.querySelectorAll('.section-nav a');
if (aboutSections.length && sidebarLinks.length) {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        sidebarLinks.forEach(l => l.classList.remove('active'));
        document.querySelector(`.section-nav a[href="#${e.target.id}"]`)?.classList.add('active');
      }
    });
  }, { rootMargin: '-20% 0px -60% 0px' });
  aboutSections.forEach(s => obs.observe(s));
}

// ── Tab switching ─────────────────────────────────────────────
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab)?.classList.add('active');
  });
});

// ── Form submit ───────────────────────────────────────────────
document.querySelectorAll('form.js-form').forEach(form => {
  form.addEventListener('submit', e => {
    e.preventDefault();
    const btn = form.querySelector('button[type=submit]');
    const msg = form.querySelector('.form-success');
    btn.disabled = true;
    btn.style.opacity = '0.6';
    if (msg) msg.style.display = 'block';
  });
});

// ══════════════════════════════════════════════════════════════
// SCROLL EFFECTS (homepage only)
// ══════════════════════════════════════════════════════════════

// ── 1. Scroll-triggered fade/slide animations ─────────────────
const animObserver = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('in-view');
      animObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -48px 0px' });

document.querySelectorAll('[data-anim]').forEach(el => animObserver.observe(el));

// ── 2. Trust bar counter animation ───────────────────────────
function animateCount(el) {
  const raw    = el.dataset.target;  // e.g. "13", "500"
  const suffix = el.dataset.suffix || ''; // e.g. "+", ""
  const target = parseInt(raw, 10);
  const dur    = 1400;
  let   start  = null;

  function step(ts) {
    if (!start) start = ts;
    const p = Math.min((ts - start) / dur, 1);
    const eased = 1 - Math.pow(1 - p, 3); // ease-out cubic
    el.textContent = Math.round(eased * target) + suffix;
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

const counterObserver = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting && e.target.dataset.target) {
      animateCount(e.target);
      counterObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.5 });

document.querySelectorAll('[data-target]').forEach(el => counterObserver.observe(el));

// ── 3. Hero parallax (subtle — content drifts up as you scroll)
const heroInner = document.querySelector('.hero-inner');
if (heroInner) {
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        const scrolled = window.scrollY;
        if (scrolled < window.innerHeight) {
          heroInner.style.transform = `translateY(${scrolled * 0.12}px)`;
          heroInner.style.opacity   = 1 - (scrolled / window.innerHeight) * 0.6;
        }
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });
}
