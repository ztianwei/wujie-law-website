/* 站点交互效果（自 site-v2 main.js 移植）
 * 在每次路由变更后由 <Effects/> 调用；返回清理函数移除全局监听。
 * 移动端菜单由 React Header 组件自行管理，不在此处理。 */

/* 三语支持：中文用无后缀字段，其余语言用 xxx_<lang> 后缀（title_en / title_ja）。 */
type Lang = 'zh' | 'en' | 'ja';

function pageLang(): Lang {
  const l = document.documentElement.lang || 'zh';
  return l.startsWith('ja') ? 'ja' : l.startsWith('en') ? 'en' : 'zh';
}

/* 取条目的本地化字段；该语言未填则返回空串，由调用方决定是否回落 */
function tr(v: Record<string, unknown>, key: string, lang: Lang): string {
  return String((lang === 'zh' ? v[key] : v[`${key}_${lang}`]) ?? '');
}

/* 界面文案三选一 */
function pick<T>(lang: Lang, zh: T, en: T, ja: T): T {
  return lang === 'ja' ? ja : lang === 'en' ? en : zh;
}

/* 非中文版只显示已翻译的条目（缺译的条目直接不出现，避免中日/中英混排） */
function translated<T extends Record<string, unknown>>(all: T[], lang: Lang, ...keys: string[]) {
  return lang === 'zh' ? all : all.filter((v) => keys.every((k) => tr(v, k, lang)));
}

export function initSiteEffects(): () => void {
  const cleanups: Array<() => void> = [];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 滚动 reveal */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
  cleanups.push(() => io.disconnect());

  /* 首页：鼠标视差 */
  const photoBox = document.querySelector<HTMLElement>('.home-photo');
  if (photoBox && !reduced && matchMedia('(pointer: fine)').matches) {
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        const dx = (e.clientX / window.innerWidth - 0.5) * 12;
        const dy = (e.clientY / window.innerHeight - 0.5) * 8;
        photoBox.style.transform = `translate(${dx}px,${dy}px)`;
        raf = 0;
      });
    };
    document.addEventListener('mousemove', onMove);
    cleanups.push(() => document.removeEventListener('mousemove', onMove));
  }

  /* 首页座右铭：鼠标划过局部发亮（光标坐标写入 CSS 变量，驱动 ::after 高亮层的圆形遮罩） */
  const motto = document.querySelector<HTMLElement>('.home-motto');
  if (motto && !reduced && matchMedia('(pointer: fine)').matches) {
    const onMottoMove = (e: MouseEvent) => {
      const r = motto.getBoundingClientRect();
      motto.style.setProperty('--mx', `${e.clientX - r.left}px`);
      motto.style.setProperty('--my', `${e.clientY - r.top}px`);
      motto.classList.add('is-lit');
    };
    const onMottoLeave = () => {
      /* 保留光斑坐标，仅移除点亮态 → 余晖在原位延迟渐隐 */
      motto.classList.remove('is-lit');
    };
    motto.addEventListener('mousemove', onMottoMove);
    motto.addEventListener('mouseleave', onMottoLeave);
    cleanups.push(() => {
      motto.removeEventListener('mousemove', onMottoMove);
      motto.removeEventListener('mouseleave', onMottoLeave);
    });
  }

  /* 业务领域：API 重建案例数据后再绑定分类 tab 切换（静态烘焙为后备） */
  const bindCaseTabs = () => {
    const caseTabs = document.querySelectorAll<HTMLElement>('.case-tab');
    caseTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        caseTabs.forEach((t) => t.classList.toggle('is-active', t === tab));
        document.querySelectorAll<HTMLElement>('.case-group').forEach((g) => {
          g.hidden = g.id !== tab.dataset.cat;
        });
      });
    });
  };

  /* 索引签名让 tr() 能按 `${key}_${lang}` 取到各语言字段 */
  type CaseItem = {
    cat?: string; sub?: string; name?: string; result?: string; personal?: boolean;
    [k: string]: unknown;
  };

  /* 主要业绩：中英同构——按一级分类分区（左对齐大标题），区内按二级分类分组
     （居中小标题，无二级分类的条目排在该分类最后、不出小标题），条目不带徽章。
     排序优先按预置分类顺序，其次按预置二级分类顺序，组内保持后台排序。
     非中文版仅显示已翻译的案例，名称/结果/分类取对应语言字段。 */
  const caseWallEl = document.querySelector<HTMLElement>('.case-wall');
  if (caseWallEl) {
    const langCases = pageLang();
    fetch('/api/cases', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((all: CaseItem[]) => {
        if (!Array.isArray(all) || !all.length) return;
        const pool = translated(all, langCases, 'name');
        if (!pool.length) return;
        document.querySelector('.case-tabs')?.remove();
        const CASE_PRESET = ['刑事辩护', '非诉及资本市场', '民商事争议解决', '数据合规及其他'];
        const SUB_PRESET: Record<string, string[]> = {
          刑事辩护: ['职务犯罪类（省部级、厅局级要案、专案）', '最高院死刑核准/复核类', '经济犯罪类', '其他'],
        };
        const catIdx = (v: CaseItem) => {
          const i = CASE_PRESET.indexOf(v.cat || '');
          return i < 0 ? CASE_PRESET.length : i;
        };
        const subIdx = (v: CaseItem) => {
          if (!v.sub) return Number.MAX_SAFE_INTEGER;
          const subs = SUB_PRESET[v.cat || ''] || [];
          const i = subs.indexOf(v.sub);
          return i < 0 ? subs.length : i;
        };
        const frag = document.createDocumentFragment();
        /* 按分类稳定分区（分类内保持后台顺序），再按二级分类分组 */
        const cats: { cat: string; items: CaseItem[] }[] = [];
        [...pool]
          .sort((a, b) => catIdx(a) - catIdx(b))
          .forEach((v) => {
            const cat = (tr(v, 'cat', langCases)) || '';
            const last = cats[cats.length - 1];
            if (last && last.cat === cat) last.items.push(v);
            else cats.push({ cat, items: [v] });
          });
        cats.forEach(({ cat, items }) => {
          if (cat) {
            const h2 = document.createElement('h2');
            h2.className = 'case-cat-title';
            h2.textContent = cat;
            frag.appendChild(h2);
          }
          const subs: { sub: string; items: CaseItem[] }[] = [];
          [...items]
            .sort((a, b) => subIdx(a) - subIdx(b))
            .forEach((v) => {
              const sub = (tr(v, 'sub', langCases)) || '';
              const last = subs[subs.length - 1];
              if (last && last.sub === sub) last.items.push(v);
              else subs.push({ sub, items: [v] });
            });
          subs.forEach((grp) => {
            if (grp.sub) {
              const h3 = document.createElement('h3');
              h3.className = 'case-group-sub';
              h3.textContent = grp.sub;
              frag.appendChild(h3);
            }
            const g = document.createElement('div');
            g.className = 'case-group';
            grp.items.forEach((v) => {
              const art = document.createElement('article');
              art.className = 'case-item';
              const head = document.createElement('div');
              head.className = 'case-head';
              const h = document.createElement('h3');
              h.textContent = (tr(v, 'name', langCases)) || '';
              head.append(h);
              const p = document.createElement('p');
              p.textContent = (tr(v, 'result', langCases)) || '';
              art.append(head, p);
              g.appendChild(art);
            });
            frag.appendChild(g);
          });
        });
        caseWallEl.replaceChildren(frag);
      })
      .catch(() => {})
      .then(bindCaseTabs);
  } else {
    bindCaseTabs();
  }

  /* 采访集锦：主题为独立实体（/api/mediathemes，顺序即分组顺序），
     条目按 theme(=主题 key) 归组渲染：主题标题 + 主题简介 + 报道条目。
     非中文版仅显示已翻译的主题与条目。 */
  const mediaItemEl = document.querySelector<HTMLElement>('.media-item');
  const mediaRoot = mediaItemEl?.closest<HTMLElement>('.prose');
  if (mediaRoot) {
    const langMedia = pageLang();
    Promise.all([
      fetch('/api/media', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject())),
      fetch('/api/mediathemes', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([all, themesRaw]) => {
        if (!Array.isArray(all) || !all.length) return;
        const themes: Array<Record<string, string>> = Array.isArray(themesRaw) ? themesRaw : [];
        const items = translated(all, langMedia, 'title', 'desc');
        if (!items.length) return;

        const buildItem = (v: Record<string, string>) => {
          const item = document.createElement('div');
          item.className = 'media-item';
          const y = document.createElement('span');
          y.className = 'year';
          y.textContent = tr(v, 'year', langMedia) || v.year || '';
          const body = document.createElement('div');
          const h = document.createElement('h3');
          if (v.url) {
            /* 有外链的条目：标题可点击跳转 */
            const a = document.createElement('a');
            a.href = v.url;
            a.target = '_blank';
            a.rel = 'noopener';
            a.className = 'text-link';
            a.textContent = tr(v, 'title', langMedia);
            h.appendChild(a);
          } else {
            h.textContent = tr(v, 'title', langMedia);
          }
          const p = document.createElement('p');
          p.textContent = tr(v, 'desc', langMedia);
          body.append(h, p);
          if (v.img) {
            const fig = document.createElement('figure');
            fig.className = 'media-shot';
            const im = document.createElement('img');
            im.src = v.img;
            im.loading = 'lazy';
            im.alt = (tr(v, 'title', langMedia)) || '';
            fig.appendChild(im);
            /* 图注暂只有中文，英文版不显示以避免中英混排 */
            if (!langMedia && v.caption) {
              const fc = document.createElement('figcaption');
              fc.textContent = v.caption;
              fig.appendChild(fc);
            }
            body.appendChild(fig);
          }
          item.append(y, body);
          return item;
        };

        const frag = document.createDocumentFragment();
        const appendGroup = (title: string, intro: string, grp: Array<Record<string, string>>) => {
          if (!grp.length) return;
          if (title) {
            const h2 = document.createElement('h2');
            h2.textContent = title;
            frag.appendChild(h2);
          }
          if (intro) {
            const p = document.createElement('p');
            p.textContent = intro;
            frag.appendChild(p);
          }
          const box = document.createElement('div');
          box.style.marginTop = '2rem';
          box.style.marginBottom = '2.5rem';
          grp.forEach((v) => box.appendChild(buildItem(v)));
          frag.appendChild(box);
        };
        const grouped = new Set<string>();
        themes.forEach((t) => {
          /* 英文版：主题必须有英文名才显示该组 */
          const title = tr(t, 'name', langMedia);
          if (langMedia && !title) return;
          const grp = items.filter((v) => v.theme === t.key);
          if (grp.length) grouped.add(t.key);
          appendGroup(title, (tr(t, 'intro', langMedia)) || '', grp);
        });
        /* 无主题或主题不存在/未翻译的条目：不出标题排在最后 */
        appendGroup('', '', items.filter((v) => !grouped.has(v.theme || '')));
        mediaRoot.replaceChildren(frag);
      })
      .catch(() => {});
  }

  /* 法律视界：滚动到底部分批加载（英文版静态无哨兵，重建时动态补） */
  const watchVideoSentinel = (el: Element) => {
    const VBATCH = 12;
    const vio = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      Array.from(document.querySelectorAll<HTMLElement>('.video-wall .video-card[hidden]'))
        .slice(0, VBATCH).forEach((c) => { c.hidden = false; });
    }, { rootMargin: '0px 0px 400px 0px' });
    vio.observe(el);
    cleanups.push(() => vio.disconnect());
  };
  const videoSentinel = document.querySelector('.video-sentinel');
  if (videoSentinel) watchVideoSentinel(videoSentinel);

  /* 法律视界：从 API 拉取全量列表重建视频墙（静态烘焙内容为后备）。
     中文版分「专业内容 / 律师感悟」两个板块切换；英文版只显示有英文标题的视频，不分板块。 */
  const videoWall = document.querySelector<HTMLElement>('.video-wall');
  if (videoWall) {
    const lang = pageLang();
    fetch('/api/videos', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((all) => {
        if (!Array.isArray(all)) return;
        const tplSrc = videoWall.querySelector<HTMLAnchorElement>('.video-card');
        if (!tplSrc) return;
        const tpl = tplSrc.cloneNode(true) as HTMLAnchorElement;

        /* 分批加载所需哨兵：静态无则补建并挂观察器 */
        const ensureSentinel = () => {
          if (document.querySelector('.video-sentinel')) return;
          const s = document.createElement('div');
          s.className = 'video-sentinel';
          s.setAttribute('aria-hidden', 'true');
          videoWall.after(s);
          watchVideoSentinel(s);
        };
        /* 微信内置浏览器拦截抖音域名：有视频号链接的视频在微信内改跳视频号 */
        const inWechat = /MicroMessenger/i.test(navigator.userAgent);
        const buildCards = (items: Array<Record<string, string>>, batch: boolean) => {
          const frag = document.createDocumentFragment();
          items.forEach((v, i) => {
            const card = tpl.cloneNode(true) as HTMLAnchorElement;
            card.hidden = batch && i >= 12;
            card.href = (inWechat && v.wx_href) ? v.wx_href : (v.href || 'https://www.douyin.com/video/' + (v.id || ''));
            const img = card.querySelector('img')!;
            const cover = v.cover || '';
            /* 相对路径统一为根路径，避免 /en/ 下解析错位 */
            img.src = /^(https?:)?\//.test(cover) || !cover ? cover : '/' + cover;
            img.loading = 'lazy';
            card.querySelector('.video-title')!.textContent = (tr(v, 'title', lang)) || '';
            frag.appendChild(card);
          });
          videoWall.replaceChildren(frag);
        };

        /* 各语言同板块定义切换 chips；非中文版仅统计已翻译的视频，板块名用对应语言 */
        const pool = translated(all, lang, 'title');
        if (!pool.length) return;
        const SECTIONS = ['专业内容', '律师感悟'];
        const LABELS = pick(lang, SECTIONS, ['Professional Content', "Lawyer's Reflections"], ['専門コンテンツ', '弁護士の所感']);
        const secOf = (v: { section?: string }) => v.section || '专业内容';
        /* 只保留有内容的板块；不足两个板块时不显示 chips */
        ensureSentinel();
        const active = SECTIONS.filter((s) => pool.some((v) => secOf(v) === s));
        const render = (s: string) => {
          buildCards(pool.filter((v) => secOf(v) === s), true);
        };
        let tabsBox = document.querySelector<HTMLElement>('.video-tabs');
        if (active.length < 2) {
          tabsBox?.remove();
          buildCards(pool, true);
          return;
        }
        if (!tabsBox) {
          tabsBox = document.createElement('div');
          tabsBox.className = 'case-tabs video-tabs';
          videoWall.parentElement!.insertBefore(tabsBox, videoWall);
        }
        tabsBox.replaceChildren(...active.map((s, i) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'chip' + (i === 0 ? ' is-active' : '');
          b.textContent = LABELS[SECTIONS.indexOf(s)];
          const n = document.createElement('span');
          n.className = 'n';
          n.textContent = String(pool.filter((v) => secOf(v) === s).length);
          b.appendChild(n);
          b.addEventListener('click', () => {
            tabsBox!.querySelectorAll('.chip').forEach((c) => c.classList.toggle('is-active', c === b));
            render(s);
          });
          return b;
        }));
        render(active[0]);
      })
      .catch(() => {});
  }

  /* 文章观点：从 API 渲染；英文版只显示有英文标题的 */
  const articleList = document.querySelector<HTMLElement>('.article-list');
  if (articleList) {
    const lang = pageLang();
    fetch('/api/articles', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((all) => {
        if (!Array.isArray(all)) return;
        const items = translated(all, lang, 'title');
        const frag = document.createDocumentFragment();
        if (!items.length) {
          const p = document.createElement('p');
          p.className = 'article-empty';
          p.textContent = pick(lang, '文章整理同步中，敬请期待。', 'Articles will be synced here.', '記事は順次公開予定です。');
          frag.appendChild(p);
        }
        items.forEach((a) => {
          const row = document.createElement('a');
          row.className = 'article-row';
          /* 有站内正文（本语言或中文兜底）→ 站内详情页；否则外链原文 */
          const hasBody = lang === 'zh' ? a.hasContent : (a[`hasContent_${lang}`] || a.hasContent);
          if (hasBody) {
            row.href = `${lang === 'zh' ? '' : `/${lang}`}/articles/${a.key}`;
          } else if (a.url) { row.href = a.url; row.target = '_blank'; row.rel = 'noopener'; } else { row.href = '#'; }
          const mk = (cls: string, text: string) => {
            const s = document.createElement('span');
            s.className = cls;
            s.textContent = text;
            return s;
          };
          row.appendChild(mk('tag', tr(a, 'tag', lang)));
          const t = mk('t', tr(a, 'title', lang));
          /* 副标题：本语言有才显示，不回落中文 */
          const sub = lang === 'zh' ? a.subtitle : a[`subtitle_${lang}`];
          if (sub) { const s = mk('sub', String(sub)); t.appendChild(s); }
          row.appendChild(t);
          row.appendChild(mk('d', lang === 'zh' ? [a.source, a.date].filter(Boolean).join(' · ') : (a.date || '')));
          frag.appendChild(row);
        });
        articleList.replaceChildren(frag);
      })
      .catch(() => {});
  }

  /* 悬浮预约按钮：页脚可见时隐藏 */
  const floatCta = document.querySelector('.float-cta');
  const footerEl = document.querySelector('.footer');
  if (floatCta && footerEl) {
    const fio = new IntersectionObserver((entries) => {
      floatCta.classList.toggle('is-hidden', entries[0].isIntersecting);
    });
    fio.observe(footerEl);
    cleanups.push(() => fio.disconnect());
  }

  /* 在线问答：API 重建列表 → 初始化筛选/搜索/分批/手风琴 */
  const qaListEl = document.querySelector<HTMLElement>('.qa-list');

  function initQa() {
    if (!qaListEl) return;
    const qaItems = Array.from(qaListEl.querySelectorAll<HTMLDetailsElement>('.qa-item'));
    const qaChips = document.querySelectorAll<HTMLElement>('.qa-cats .chip');
    const qaSearch = document.querySelector<HTMLInputElement>('.qa-search input');
    const qaEmpty = qaListEl.querySelector<HTMLElement>('.qa-empty');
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
        (!kw || (el.textContent || '').toLowerCase().includes(kw)));
      qaMatchCount = matches.length;
      qaItems.forEach((el) => { el.hidden = true; });
      matches.slice(0, qaShown).forEach((el) => { el.hidden = false; });
      if (qaEmpty) qaEmpty.hidden = matches.length > 0;
    };

    if (qaSentinel) {
      const qio = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && qaShown < qaMatchCount) {
          qaShown += BATCH;
          applyQa();
        }
      }, { rootMargin: '0px 0px 300px 0px' });
      qio.observe(qaSentinel);
      cleanups.push(() => qio.disconnect());
    }

    qaItems.forEach((el) => {
      el.addEventListener('toggle', () => {
        if (el.open) qaItems.forEach((o) => { if (o !== el) o.open = false; });
      });
    });

    qaChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        qaChips.forEach((c) => c.classList.toggle('is-active', c === chip));
        qaCat = chip.dataset.cat || 'all';
        qaShown = BATCH;
        applyQa();
      });
    });
    if (qaSearch) qaSearch.addEventListener('input', () => { qaKw = qaSearch.value; qaShown = BATCH; applyQa(); });
    applyQa();
  }

  if (qaListEl) {
    const lang = pageLang();
    fetch('/api/qa', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((all) => {
        if (!Array.isArray(all) || !all.length) return;
        const items = translated(all, lang, 'q', 'a');
        const tpl = qaListEl.querySelector<HTMLDetailsElement>('.qa-item');
        if (!tpl) return;
        qaListEl.querySelectorAll('.qa-item').forEach((el) => el.remove());
        const anchor = qaListEl.querySelector('.qa-empty');
        const catOf = (v: Record<string, unknown>) => tr(v, 'cat', lang);
        items.forEach((v, i) => {
          const d = tpl.cloneNode(true) as HTMLDetailsElement;
          d.dataset.cat = catOf(v);
          d.open = i === 0;
          d.hidden = false;
          const summary = d.querySelector('summary')!;
          const svg = summary.querySelector('svg');
          summary.textContent = tr(v, 'q', lang);
          if (svg) summary.appendChild(svg);
          d.querySelector('p')!.textContent = tr(v, 'a', lang);
          qaListEl.insertBefore(d, anchor);
        });
        /* 分类 chips 按数据动态重建：后台新建/翻译的分类自动获得筛选入口。
           非中文版用 cat_<lang>，未填该语言分类名的条目仅归入 All。 */
        const catsBox = document.querySelector<HTMLElement>('.qa-cats');
        if (catsBox) {
          const allChip = catsBox.querySelector<HTMLElement>('.chip[data-cat="all"]');
          /* 分类 chips 按预置顺序排列（新自定义分类排在末尾，无条目的预置分类不显示） */
          const PRESET = pick(lang,
            ['刑事', '民商事', '非诉及资本市场', '建筑工程', '其他'],
            ['Criminal', 'Civil & Commercial', 'Non-litigation & Capital Markets', 'Construction', 'Others'],
            ['刑事', '民商事', '非訟・資本市場', '建設工事', 'その他']);
          const cats = Array.from(new Set(items.map(catOf).filter(Boolean)));
          cats.sort((a, b) => {
            const ia = PRESET.indexOf(a);
            const ib = PRESET.indexOf(b);
            return (ia < 0 ? PRESET.length : ia) - (ib < 0 ? PRESET.length : ib);
          });
          const mkChip = (cat: string, label: string, n: number, active: boolean) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'chip' + (active ? ' is-active' : '');
            b.dataset.cat = cat;
            b.textContent = label;
            const s = document.createElement('span');
            s.className = 'n';
            s.textContent = String(n);
            b.appendChild(s);
            return b;
          };
          const frag2 = document.createDocumentFragment();
          frag2.appendChild(mkChip(
            'all',
            (allChip?.firstChild?.textContent || pick(lang, '全部', 'All', 'すべて')).trim(),
            items.length,
            true,
          ));
          cats.forEach((c) => {
            frag2.appendChild(mkChip(c, c, items.filter((v) => catOf(v) === c).length, false));
          });
          catsBox.replaceChildren(frag2);
        }
      })
      .catch(() => {})
      .then(initQa);
  }

  /* 武婕语录：API 重建（保留开头来源说明段，主题按数据出现顺序分组；
     英文版仅显示主题与内容都有英文的条目，来源为空则不显示出处行） */
  const quotesBox = document.querySelector<HTMLElement>('.prose.quotes');
  if (quotesBox) {
    const langQ = pageLang();
    fetch('/api/quotes', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((all) => {
        if (!Array.isArray(all) || !all.length) return;
        const items = translated(all, langQ, 'cat', 'text');
        if (!items.length) return;
        const intro = quotesBox.firstElementChild;
        const frag = document.createDocumentFragment();
        const catOf = (v: Record<string, unknown>) => tr(v, 'cat', langQ);
        const cats: string[] = [];
        items.forEach((v) => { const c = catOf(v); if (c && !cats.includes(c)) cats.push(c); });
        cats.forEach((c) => {
          const h = document.createElement('h2');
          h.textContent = c;
          frag.appendChild(h);
          items.filter((v) => catOf(v) === c).forEach((v) => {
            const fig = document.createElement('figure');
            fig.className = 'quote-item';
            const bq = document.createElement('blockquote');
            bq.textContent = tr(v, 'text', langQ);
            fig.appendChild(bq);
            const src = tr(v, 'source', langQ);
            if (src) {
              const fc = document.createElement('figcaption');
              fc.textContent = src;
              fig.appendChild(fc);
            }
            frag.appendChild(fig);
          });
        });
        quotesBox.replaceChildren(...(intro ? [intro] : []), frag);
      })
      .catch(() => {});
  }

  /* 表单提交 → /api/submit（预约法律咨询 / 在线提问），后台「咨询预约」板块查看 */
  document.querySelectorAll<HTMLFormElement>('form.form').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const hint = form.querySelector<HTMLElement>('.form-hint');
      const btn = form.querySelector<HTMLButtonElement>('button[type="submit"]');
      const fd = new FormData(form);
      const isQuestion = fd.has('question');
      const lang = pageLang();
      const payload = isQuestion
        ? {
            type: 'question',
            name: String(fd.get('name') || ''),
            contact: String(fd.get('contact') || ''),
            msg: String(fd.get('question') || ''),
          }
        : {
            type: 'consult',
            name: String(fd.get('name') || ''),
            contact: String(fd.get('phone') || ''),
            msg: [fd.get('case'), fd.get('demand') ? `【诉求】${fd.get('demand')}` : '']
              .filter(Boolean).join('\n'),
          };
      if (btn) btn.disabled = true;
      try {
        const r = await fetch('/api/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'error');
        /* 成功后收起表单只留结果，附「再次提问/预约」按钮恢复表单 */
        const fields = [...form.children].filter(
          (el) => !el.classList.contains('form-hint') && !el.classList.contains('form-again'),
        ) as HTMLElement[];
        fields.forEach((el) => { el.hidden = true; });
        if (hint) hint.hidden = false;
        let again = form.querySelector<HTMLButtonElement>('.form-again');
        if (!again) {
          again = document.createElement('button');
          again.type = 'button';
          again.className = 'btn btn-ghost form-again';
          again.style.justifySelf = 'center';
          again.textContent = isQuestion
            ? pick(lang, '再次提问', 'Ask another question', 'もう一度質問する')
            : pick(lang, '再次预约', 'Book another consultation', '再度予約する');
          again.addEventListener('click', () => {
            form.reset();
            fields.forEach((el) => { el.hidden = false; });
            if (hint) hint.hidden = true;
            if (btn) btn.disabled = false;
            again!.hidden = true;
          });
          form.appendChild(again);
        }
        again.hidden = false;
      } catch (err) {
        if (btn) btn.disabled = false;
        if (hint) {
          hint.textContent = lang
            ? 'Submission failed, please try again later or contact us by phone.'
            : `提交失败：${(err as Error).message || '请稍后重试或电话联系'}`;
          hint.hidden = false;
        }
      }
    });
  });

  return () => cleanups.forEach((fn) => fn());
}
