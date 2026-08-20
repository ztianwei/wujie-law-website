#!/usr/bin/env python3
"""按线上/本地 API 的日语字段，生成 pages.ts 里各内页的 ja 静态快照并注入。

快照只负责 SSR 首屏与 SEO：页面加载后 site-effects.ts 会用 /api/* 重新渲染，
因此快照允许略微滞后，但 **DOM 结构必须与 en/zh 版一致**——site-effects 依赖
.case-wall / .video-wall / .qa-cats / .qa-list 等挂载点，结构缺失会让日语页功能失效。

用法（site-v4 已在本地跑起来时）：
  python3 scripts/regen-ja-snapshots.py [--base http://localhost:4400] [--dry]
"""
import argparse
import html
import json
import re
import subprocess
import sys
import os

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES_TS = os.path.join(BASE, 'site-v4', 'src', 'content', 'pages.ts')

CASE_PRESET = ['刑事辩护', '非诉及资本市场', '民商事争议解决', '数据合规及其他']
SUB_PRESET = {'刑事辩护': ['职务犯罪类（省部级、厅局级要案、专案）', '最高院死刑核准/复核类',
                         '经济犯罪类', '其他']}
QA_PRESET_JA = ['刑事', '民商事', '非訟・資本市場', '建設工事', 'その他']
SECTIONS = ['专业内容', '律师感悟']
SECTION_LABEL = {
    'zh': {'专业内容': '专业内容', '律师感悟': '律师感悟'},
    'en': {'专业内容': 'Professional Content', '律师感悟': "Lawyer's Reflections"},
    'ja': {'专业内容': '専門コンテンツ', '律师感悟': '弁護士の所感'},
}

E = lambda s: html.escape(str(s or ''), quote=True)


def api(base, path):
    r = subprocess.run(['curl', '-sf', f'{base}/api/{path}'], capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(f'拉取 /api/{path} 失败')
    return json.loads(r.stdout)


def ja(v, key):
    """取日语字段；缺译返回空串（缺译条目一律不进快照，避免中日混排）"""
    return (v.get(f'{key}_ja') or '').strip()


def field(v, key, lang):
    """按语言取字段：中文用原字段，其余用 key_<lang>"""
    return ((v.get(key) if lang == 'zh' else v.get(f'{key}_{lang}')) or '').strip()


def group_adjacent(items, keyfn):
    out = []
    for v in items:
        k = keyfn(v)
        if out and out[-1][0] == k:
            out[-1][1].append(v)
        else:
            out.append((k, [v]))
    return out


# ---------- 主要业绩 ----------
def render_practice(cases):
    pool = [v for v in cases if ja(v, 'name')]
    cat_idx = lambda v: CASE_PRESET.index(v['cat']) if v.get('cat') in CASE_PRESET else len(CASE_PRESET)

    def sub_idx(v):
        if not v.get('sub'):
            return 1 << 30
        subs = SUB_PRESET.get(v.get('cat') or '', [])
        return subs.index(v['sub']) if v['sub'] in subs else len(subs)

    parts = []
    for cat, items in group_adjacent(sorted(pool, key=cat_idx), lambda v: ja(v, 'cat')):
        if cat:
            parts.append(f'    <h2 class="case-cat-title">{E(cat)}</h2>')
        for sub, grp in group_adjacent(sorted(items, key=sub_idx), lambda v: ja(v, 'sub')):
            if sub:
                parts.append(f'    <h3 class="case-group-sub">{E(sub)}</h3>')
            parts.append('    <div class="case-group">')
            for v in grp:
                parts.append(
                    '      <article class="case-item">\n'
                    '        <div class="case-head">\n'
                    f'          <h3>{E(ja(v, "name"))}</h3>\n'
                    '        </div>\n'
                    f'        <p>{E(ja(v, "result"))}</p>\n'
                    '      </article>')
            parts.append('    </div>')
    body = '\n'.join(parts)
    return f'\n<div class="container wide">\n  <div class="case-wall" data-reveal>\n{body}\n  </div>\n</div>\n'


# ---------- 法律视界 ----------
def render_videos(videos, lang='ja'):
    pool = [v for v in videos if field(v, 'title', lang)]
    secof = lambda v: v.get('section') or '专业内容'
    active = [s for s in SECTIONS if any(secof(v) == s for v in pool)]
    chips = ''.join(
        f'<button class="chip{" is-active" if i == 0 else ""}" type="button">'
        f'{E(SECTION_LABEL[lang][s])}<span class="n">{sum(1 for v in pool if secof(v) == s)}</span></button>'
        for i, s in enumerate(active))
    tabs = (f'  <div class="case-tabs video-tabs" data-reveal>\n    {chips}\n  </div>\n'
            if len(active) > 1 else '')
    cards = []
    for v in pool:
        if active and secof(v) != active[0]:
            continue  # 首帧只渲染首个板块，与 site-effects 的初始状态一致
        cards.append(
            f'    <a class="video-card" href="{E(v.get("href"))}" target="_blank" rel="noopener">\n'
            f'      <img src="{E(v.get("cover"))}" alt="" loading="lazy">\n'
            '      <span class="video-play" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20"'
            ' fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg></span>\n'
            f'      <span class="video-title">{E(field(v, "title", lang))}</span>\n'
            '    </a>')
    body = '\n'.join(cards)
    return (f'\n<div class="container wide">\n{tabs}'
            f'  <div class="video-wall" data-reveal>\n{body}\n  </div>\n</div>\n')


# ---------- 在线问答 ----------
QA_INTRO_1 = ('法律に関するご質問をお寄せください。重要かつ複雑なご質問には、'
              'できるだけ速やかに専門的な回答をお返しします。選定したQ&Aは匿名化のうえ、こちらに掲載します。')
QA_INTRO_2 = ('以下の回答は一般的な参考情報であり、法的助言を構成するものでも、'
              '弁護士・依頼者の関係を生じさせるものでもありません。個別の案件については'
              '<a href="contact" style="color:var(--gold-400); border-bottom:1px solid var(--hairline);">'
              '正式なご相談をご予約</a>ください。掲載中のQ&Aは中国語版を基本としています。')
PLUS_SVG = ('<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"'
            ' stroke-width="1.6" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>')
SEND_SVG = ('<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor"'
            ' stroke-width="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>')


def render_qa(qa):
    pool = [v for v in qa if ja(v, 'q') and ja(v, 'a')]
    cats = []
    for v in pool:
        c = ja(v, 'cat')
        if c and c not in cats:
            cats.append(c)
    cats.sort(key=lambda c: QA_PRESET_JA.index(c) if c in QA_PRESET_JA else len(QA_PRESET_JA))
    chips = [f'<button class="chip is-active" type="button" data-cat="all">すべて'
             f'<span class="n">{len(pool)}</span></button>']
    for c in cats:
        n = sum(1 for v in pool if ja(v, 'cat') == c)
        chips.append(f'<button class="chip" type="button" data-cat="{E(c)}">{E(c)}'
                     f'<span class="n">{n}</span></button>')
    items = []
    for i, v in enumerate(pool):
        op = ' open' if i == 0 else ''
        items.append(
            f'    <details class="qa-item" data-cat="{E(ja(v, "cat"))}"{op}>\n'
            f'      <summary>{E(ja(v, "q"))}{PLUS_SVG}</summary>\n'
            f'      <p>{E(ja(v, "a"))}</p>\n'
            '    </details>')
    return f'''
<div class="container wide">
  <div class="prose" data-reveal>
    <p class="muted" style="color:var(--mist); font-size:.9rem;">{QA_INTRO_1}</p>
    <p class="muted" style="color:var(--mist); font-size:.9rem;">{QA_INTRO_2}</p>
  </div>

  <div class="qa-layout">
  <div class="qa-main">
  <div class="qa-tools" data-reveal>
    <label class="qa-search">
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
      <input type="search" placeholder="質問と回答を検索" aria-label="質問と回答を検索">
    </label>
    <div class="qa-cats" aria-label="Q&amp;Aのカテゴリ">
      {''.join(chips)}
    </div>
  </div>

  <div class="qa-list" data-reveal>
{chr(10).join(items)}
    <p class="qa-empty" hidden>該当するQ&amp;Aはありません。別のキーワードでお試しください。</p>
    <div class="qa-sentinel" aria-hidden="true"></div>
  </div>
  </div>

  <aside class="qa-side" data-reveal>
  <form class="form">
    <p style="text-align:center; font-family:var(--serif); font-weight:600; letter-spacing:.2em; margin-bottom:.4rem;">質問する</p>
    <div class="form-row">
      <label><span>お名前</span><input type="text" name="name" placeholder="お呼びする際のお名前"></label>
      <label><span>ご連絡先</span><input type="text" name="contact" placeholder="ご返信先の電話番号またはメール"></label>
    </div>
    <label><span>ご質問の内容</span><textarea name="question" rows="8" placeholder="直面している法律問題をご記入ください"></textarea></label>
    <button class="btn btn-wine" type="submit">送信 {SEND_SVG}</button>
    <p class="form-hint" hidden>ご質問を受け付けました。追ってご返信いたします。重要なご質問は、Q&amp;Aにも掲載させていただく場合があります。</p>
  </form>
  </aside>
  </div>
</div>
'''


# ---------- 武婕语录 ----------
def render_quotes(quotes):
    pool = [v for v in quotes if ja(v, 'text')]
    parts = []
    for cat, items in group_adjacent(pool, lambda v: ja(v, 'cat')):
        if cat:
            parts.append(f'  <h2>{E(cat)}</h2>')
        for v in items:
            src = ja(v, 'source')
            cite = f'\n    <figcaption>{E(src)}</figcaption>' if src else ''
            parts.append(
                '  <figure class="quote-item">\n'
                f'    <blockquote>{E(ja(v, "text"))}</blockquote>{cite}\n'
                '  </figure>')
    intro = ('『人民日報』、涼子インタビュー録、法合家およびポッドキャスト番組での'
             'インタビューより抜粋。日本語訳は非公式のものです。')
    return (f'\n<div class="container prose quotes" data-reveal>\n'
            f'  <p class="muted" style="text-align:center; color:var(--mist); font-size:.9rem;'
            f' margin-bottom:2.5rem;">{intro}</p>\n' + '\n'.join(parts) + '\n</div>\n')


# ---------- 采访集锦 ----------
def render_media(media, themes):
    parts = []
    for t in themes:
        name = ja(t, 'name')
        if not name:
            continue
        items = [v for v in media if v.get('theme') == t['key'] and ja(v, 'title') and ja(v, 'desc')]
        if not items:
            continue
        parts.append(f'  <h2>{E(name)}</h2>')
        intro = ja(t, 'intro')
        if intro:
            parts.append(f'  <p>{E(intro)}</p>')
        parts.append('  <div style="margin-top:2rem; margin-bottom:2.5rem;">')
        for v in items:
            year = ja(v, 'year') or v.get('year') or ''
            title = E(ja(v, 'title'))
            head = (f'<a href="{E(v["url"])}" target="_blank" rel="noopener">{title}</a>'
                    if v.get('url') else title)
            img = (f'\n        <img src="{E(v["img"])}" alt="{title}" loading="lazy">'
                   if v.get('img') else '')
            parts.append(
                '    <div class="media-item">\n'
                f'      <span class="year">{E(year)}</span>\n'
                '      <div>\n'
                f'        <h3>{head}</h3>\n'
                f'        <p>{E(ja(v, "desc"))}</p>{img}\n'
                '      </div>\n'
                '    </div>')
        parts.append('  </div>')
    # 无主题的条目单独成组
    loose = [v for v in media if not v.get('theme') and ja(v, 'title') and ja(v, 'desc')]
    if loose:
        parts.append('  <div style="margin-top:2rem; margin-bottom:2.5rem;">')
        for v in loose:
            parts.append(
                '    <div class="media-item">\n'
                f'      <span class="year">{E(ja(v, "year") or v.get("year") or "")}</span>\n'
                f'      <div>\n        <h3>{E(ja(v, "title"))}</h3>\n'
                f'        <p>{E(ja(v, "desc"))}</p>\n      </div>\n'
                '    </div>')
        parts.append('  </div>')
    return '\n<div class="container prose" data-reveal>\n' + '\n'.join(parts) + '\n</div>\n'


# ---------- 文章观点 ----------
def render_articles(articles):
    pool = [v for v in articles if ja(v, 'title')]
    if not pool:
        rows = '    <p class="article-empty">記事は順次公開予定です。</p>'
    else:
        rows = '\n'.join(
            f'    <a class="article-row" href="{E(v.get("url") or "#")}"'
            f'{" target=\"_blank\" rel=\"noopener\"" if v.get("url") else ""}>'
            f'<span class="tag">{E(ja(v, "tag"))}</span>'
            f'<span class="t">{E(ja(v, "title"))}</span>'
            f'<span class="d">{E(v.get("date") or "")}</span></a>'
            for v in pool)
    return f'\n<div class="container wide">\n  <div class="article-list" data-reveal>\n{rows}\n  </div>\n</div>\n'


# ---------- 纯静态页 ----------
TEACHING_JA = '''
<div class="container prose" data-reveal>
  <p class="lede" style="text-align:center;">武婕弁護士は中国政法大学商学院のMBA実務指導教員および同大学の非常勤講師として、学部および大学院の講義を担当しています。</p>
  <p style="text-align:center; max-width:44rem; margin-left:auto; margin-right:auto;">担当科目は「公益と法」「ブロックチェーンとデジタル経済」「刑事弁護実務」など。重大な職務犯罪、死刑再審査、経済犯罪の各事件で得た一次的な経験を、教室での講義に還元しています。</p>
  <figure class="photo-band">
    <img src="/assets/photos/teaching-panorama.jpg" alt="大学での講義後、学生たちと" loading="lazy" style="aspect-ratio:2.17/1;">
  </figure>
  <figure class="photo-duo">
    <img src="/assets/photos/teaching-blockchain.jpg" alt="中国政法大学での「ブロックチェーンとデジタル経済」の講義" loading="lazy">
    <img src="/assets/photos/teaching-podium.jpg" alt="中国政法大学の教壇に立つ武婕弁護士" loading="lazy">
  </figure>
  <figure class="photo-band" style="margin-top:1rem;">
    <img src="/assets/photos/teaching-class.jpg" alt="法律実務科目の受講生たちと" loading="lazy" style="aspect-ratio:16/10;">
  </figure>
</div>
'''

CONTACT_JA = '''
<div class="container wide">
  <div class="contact-grid">
  <div class="contact-info" data-reveal>
  <ul class="contact-list">
    <li>
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>
      <div><span class="k">電話</span><a href="tel:01083913636">010-8391 3636</a></div>
    </li>
    <li>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>
      <div><span class="k">メール</span><a href="mailto:wujie_legalteam@126.com">wujie_legalteam@126.com</a></div>
    </li>
    <li>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>
      <div><span class="k">事務所</span>北京市西城区宣武門外大街10号<br>庄勝広場中央オフィスタワー北棟16階</div>
    </li>
  </ul>
  <div class="contact-map"><iframe src="https://www.openstreetmap.org/export/embed.html?bbox=116.3650%2C39.8915%2C116.3740%2C39.8990&amp;layer=mapnik&amp;marker=39.8952%2C116.3695" title="事務所所在地の地図" loading="lazy"></iframe></div><a class="map-nav" href="https://uri.amap.com/marker?position=116.375717,39.896581&amp;name=%E5%BA%84%E8%83%9C%E5%B9%BF%E5%9C%BA%E4%B8%AD%E5%A4%AE%E5%8A%9E%E5%85%AC%E6%A5%BC&amp;src=wujie-law&amp;callnative=1" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/></svg><span>高徳地図で経路を開く</span></a>
  </div>

  <form class="form" id="form" data-reveal>
    <p style="text-align:center; font-family:var(--serif); font-weight:600; letter-spacing:.2em; margin-bottom:.4rem;">オンライン相談</p>
    <div class="form-row">
      <label><span>お名前 <i>*</i></span><input type="text" name="name" required placeholder="お呼びする際のお名前"></label>
      <label><span>電話番号 <i>*</i></span><input type="tel" name="phone" required placeholder="ご連絡可能な番号"></label>
    </div>
    <label><span>事案の概要</span><textarea name="case" rows="4" placeholder="事実関係と現在の段階を簡潔にご記入ください"></textarea></label>
    <label><span>ご要望</span><textarea name="demand" rows="3" placeholder="必要とされている法的支援の内容"></textarea></label>
    <button class="btn btn-wine" type="submit">送信 <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
    <p class="form-hint" hidden>お問い合わせを受け付けました。追ってご連絡いたします。</p>
  </form>
  </div>
</div>
'''


def inject(pages_src, slug, html_ja, lang='ja'):
    """把某语言的键写入 PAGE_HTML[slug]；已存在则替换。"""
    i = pages_src.index('export const PAGE_HTML')
    j = pages_src.index(f'"{slug}": {{', i)
    # 定位该 slug 对象的结尾（其后第一个 "\n  },"）
    end = pages_src.index('\n  },', j)
    block = pages_src[j:end]
    lit = json.dumps(html_ja, ensure_ascii=False)
    # 已存在则原地替换（不碰前后逗号）；不存在才追加一个带前导逗号的新键
    m = re.search(r'"%s": "(?:[^"\\]|\\.)*"' % lang, block)
    if m:
        block = block[:m.start()] + f'"{lang}": {lit}' + block[m.end():]
    else:
        block = block.rstrip().rstrip(',') + f',\n    "{lang}": {lit}'
    return pages_src[:j] + block + pages_src[end:]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:4400')
    ap.add_argument('--dry', action='store_true')
    ap.add_argument('--videos-all-langs', action='store_true',
                    help='只重建 videos 页的 zh/en/ja 三语快照（videos 数据大改后用）')
    a = ap.parse_args()

    data = {c: api(a.base, c) for c in
            ('cases', 'videos', 'qa', 'quotes', 'media', 'mediathemes', 'articles')}
    built = {
        'practice': render_practice(data['cases']),
        'videos': render_videos(data['videos']),  # ja；zh/en 在下面单独重建
        'qa': render_qa(data['qa']),
        'quotes': render_quotes(data['quotes']),
        'media': render_media(data['media'], data['mediathemes']),
        'articles': render_articles(data['articles']),
        'teaching': TEACHING_JA,
        'contact': CONTACT_JA,
    }
    src = open(PAGES_TS, encoding='utf-8').read()
    if a.videos_all_langs:
        # videos 的板块 chips 与首帧卡片依赖数据，数据大改后三语都要重建
        for lg in ('zh', 'en', 'ja'):
            h = render_videos(data['videos'], lg)
            src = inject(src, 'videos', h, lg)
            print(f'  videos/{lg:2}   {len(h):7} 字符')
        open(PAGES_TS, 'w', encoding='utf-8').write(src)
        return
    for slug, h in built.items():
        src = inject(src, slug, h)
        print(f'  {slug:10} {len(h):7} 字符')
    if a.dry:
        print('\n--dry：未写入')
        return
    open(PAGES_TS, 'w', encoding='utf-8').write(src)
    print(f'\n已注入 {len(built)} 页的 ja 快照 → {PAGES_TS}')


if __name__ == '__main__':
    main()
