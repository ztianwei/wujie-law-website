/* 武婕律师网站 v2 · 交互脚本 */
(function () {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 移动端全屏菜单 */
  const toggle = document.getElementById('navToggle');
  const overlay = document.getElementById('menuOverlay');
  if (toggle && overlay) {
    const setMenu = (open) => {
      toggle.classList.toggle('is-open', open);
      overlay.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open);
      overlay.setAttribute('aria-hidden', !open);
      document.body.style.overflow = open ? 'hidden' : '';
    };
    toggle.addEventListener('click', () => setMenu(!overlay.classList.contains('is-open')));
    overlay.querySelectorAll('a').forEach((a, i) => {
      a.style.setProperty('--i', i);
      a.addEventListener('click', () => setMenu(false));
    });
  }

  /* 滚动 reveal（内页） */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));

  /* 首页：鼠标视差（人像容器轻微跟随，入场动画在 img 上互不干扰） */
  const photoBox = document.querySelector('.home-photo');
  if (photoBox && !reduced && matchMedia('(pointer: fine)').matches) {
    let raf = null;
    document.addEventListener('mousemove', (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        const dx = (e.clientX / window.innerWidth - 0.5) * 12;
        const dy = (e.clientY / window.innerHeight - 0.5) * 8;
        photoBox.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        raf = null;
      });
    });
  }

  /* 业务领域：案例分类 tab 切换 */
  const caseTabs = document.querySelectorAll('.case-tab');
  caseTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      caseTabs.forEach((t) => t.classList.toggle('is-active', t === tab));
      document.querySelectorAll('.case-group').forEach((g) => {
        g.hidden = g.id !== tab.dataset.cat;
      });
    });
  });

  /* 法律视界：滚动到底部分批加载视频卡片（实时查询，兼容动态重建后的卡片） */
  const videoSentinel = document.querySelector('.video-sentinel');
  if (videoSentinel) {
    const VBATCH = 12;
    new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      Array.from(document.querySelectorAll('.video-wall .video-card[hidden]'))
        .slice(0, VBATCH).forEach((el) => { el.hidden = false; });
    }, { rootMargin: '0px 0px 400px 0px' }).observe(videoSentinel);
  }

  /* 法律视界：从 API 拉取全量列表重建视频墙（管理页增删改查即时生效；
     API 不可用时保留构建期烘焙的静态卡片作为后备） */
  const videoWall = document.querySelector('.video-wall');
  if (videoWall && document.documentElement.lang !== 'en' && location.protocol.startsWith('http')) {
    fetch('/api/videos', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((items) => {
        if (!Array.isArray(items) || !items.length) return;
        const tpl = videoWall.querySelector('.video-card');
        if (!tpl) return;
        const frag = document.createDocumentFragment();
        items.forEach((v, i) => {
          const card = tpl.cloneNode(true);
          card.hidden = i >= 12;
          card.href = v.href || ('https://www.douyin.com/video/' + (v.id || ''));
          const img = card.querySelector('img');
          img.src = v.cover || '';
          img.loading = 'lazy';
          card.querySelector('.video-title').textContent = v.title || '';
          frag.appendChild(card);
        });
        videoWall.replaceChildren(frag);
      })
      .catch(() => {});
  }

  /* 文章观点：从 API 渲染文章列表（管理页维护）。
     英文版只显示填写了英文标题的文章，且不带中文分类/来源，避免中英混排 */
  const articleList = document.querySelector('.article-list');
  if (articleList && location.protocol.startsWith('http')) {
    const isEn = document.documentElement.lang === 'en';
    fetch('/api/articles', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((all) => {
        if (!Array.isArray(all)) return;
        const items = isEn ? all.filter((a) => a.title_en) : all;
        const frag = document.createDocumentFragment();
        if (!items.length) {
          const p = document.createElement('p');
          p.className = 'article-empty';
          p.textContent = isEn ? 'Articles will be synced here.' : '文章整理同步中，敬请期待。';
          frag.appendChild(p);
        }
        items.forEach((a) => {
          const row = document.createElement('a');
          row.className = 'article-row';
          if (a.url) { row.href = a.url; row.target = '_blank'; row.rel = 'noopener'; } else { row.href = '#'; }
          const mk = (cls, text) => {
            const s = document.createElement('span');
            s.className = cls;
            s.textContent = text;
            return s;
          };
          row.appendChild(mk('tag', isEn ? '' : (a.tag || '')));
          row.appendChild(mk('t', isEn ? a.title_en : (a.title || '')));
          row.appendChild(mk('d', isEn ? (a.date || '') : [a.source, a.date].filter(Boolean).join(' · ')));
          frag.appendChild(row);
        });
        articleList.replaceChildren(frag);
      })
      .catch(() => {});
  }

  /* 悬浮预约按钮：页脚进入视口时隐藏，避免遮挡 */
  const floatCta = document.querySelector('.float-cta');
  const footerEl = document.querySelector('.footer');
  if (floatCta && footerEl) {
    new IntersectionObserver((entries) => {
      floatCta.classList.toggle('is-hidden', entries[0].isIntersecting);
    }).observe(footerEl);
  }

  /* 在线问答：从 API 重建列表（管理页维护；英文版只显示有英文翻译的），
     然后初始化分类筛选 + 全文搜索 + 分批加载。API 失效时用静态烘焙内容。 */
  const qaListEl = document.querySelector('.qa-list');
  if (qaListEl && location.protocol.startsWith('http')) {
    const isEn = document.documentElement.lang === 'en';
    fetch('/api/qa', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((all) => {
        if (!Array.isArray(all) || !all.length) return;
        const items = isEn ? all.filter((v) => v.q_en && v.a_en) : all;
        const tpl = qaListEl.querySelector('.qa-item');
        if (!tpl) return;
        qaListEl.querySelectorAll('.qa-item').forEach((el) => el.remove());
        const anchor = qaListEl.querySelector('.qa-empty');
        items.forEach((v, i) => {
          const d = tpl.cloneNode(true);
          d.dataset.cat = v.cat || '';
          d.open = i === 0;
          d.hidden = false;
          const summary = d.querySelector('summary');
          const svg = summary.querySelector('svg');
          summary.textContent = isEn ? v.q_en : v.q;
          if (svg) summary.appendChild(svg);
          d.querySelector('p').textContent = isEn ? v.a_en : v.a;
          qaListEl.insertBefore(d, anchor);
        });
        /* 更新分类计数；英文版隐藏 0 条的分类 */
        document.querySelectorAll('.qa-cats .chip').forEach((chip) => {
          const c = chip.dataset.cat;
          const n = c === 'all' ? items.length : items.filter((v) => v.cat === c).length;
          const nEl = chip.querySelector('.n');
          if (nEl) nEl.textContent = n;
          if (isEn && c !== 'all') chip.hidden = n === 0;
        });
      })
      .catch(() => {})
      .then(initQa);
  } else if (qaListEl) {
    initQa();
  }

  /* 分类筛选 + 全文搜索 + 显示更多（在列表重建完成后初始化） */
  function initQa() {
    const qaItems = Array.from(qaListEl.querySelectorAll('.qa-item'));
    const qaChips = document.querySelectorAll('.qa-cats .chip');
    const qaSearch = document.querySelector('.qa-search input');
    const qaEmpty = qaListEl.querySelector('.qa-empty');
    const qaSentinel = qaListEl.querySelector('.qa-sentinel');
    const BATCH = 10;
    let qaCat = 'all';
    let qaKw = '';
    let qaShown = BATCH;
    let qaMatchCount = 0;

    const applyQa = () => {
      const kw = qaKw.trim().toLowerCase();
      const matches = qaItems.filter((el) =>
        (qaCat === 'all' || el.dataset.cat === qaCat) &&
        (!kw || el.textContent.toLowerCase().includes(kw)));
      qaMatchCount = matches.length;
      qaItems.forEach((el) => { el.hidden = true; });
      matches.slice(0, qaShown).forEach((el) => { el.hidden = false; });
      if (qaEmpty) qaEmpty.hidden = matches.length > 0;
    };

    /* 滚动到底部自动加载下一批 */
    if (qaSentinel) {
      new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && qaShown < qaMatchCount) {
          qaShown += BATCH;
          applyQa();
        }
      }, { rootMargin: '0px 0px 300px 0px' }).observe(qaSentinel);
    }

    /* 手风琴：展开一条时折叠其余 */
    qaItems.forEach((el) => {
      el.addEventListener('toggle', () => {
        if (el.open) qaItems.forEach((o) => { if (o !== el) o.open = false; });
      });
    });

    qaChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        qaChips.forEach((c) => c.classList.toggle('is-active', c === chip));
        qaCat = chip.dataset.cat;
        qaShown = BATCH;
        applyQa();
      });
    });
    if (qaSearch) qaSearch.addEventListener('input', () => { qaKw = qaSearch.value; qaShown = BATCH; applyQa(); });
    applyQa();
  }

  /* 表单（原型：前端提示，正式版接 API） */
  document.querySelectorAll('form.form').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const hint = form.querySelector('.form-hint');
      if (hint) hint.hidden = false;
      const btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
    });
  });
})();
