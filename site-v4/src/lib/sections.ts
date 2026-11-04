/* 内页可编辑区块 → HTML。
 * 输出结构与 src/content/pages.ts 里的静态 about 片段严格一致（container prose /
 * photo-band / work-item / muted / lede），否则前台样式会变。
 *
 * 后台存的是纯文本，不是 HTML：渲染时统一转义，只额外支持 **粗体** 一种内联标记。
 * 律师改内容不会写坏标签，也不可能注入脚本。
 *
 * 各 type 的 body 约定：
 *   para     段落。空行分段 → 多个 <p>；段内单换行 → <br>
 *   list     列表。每行一条 <li>；`正文||小字` 的小字部分渲染为 <small>
 *   work     著作卡片。每 3 行一组（标题/出版信息/简介），组间空行分隔
 *   image    图片 URL（不分语言，heading 作 alt）
 *   keywords 关键词行（muted + 字距）
 *   lede     页首导语（英文 about 用，中文留空即不渲染）
 */
import type { SectionEntry } from './storage';

/* 取区块的本地化字段：中文用原字段，其余语言用 xxx_<locale> */
const field = (s: SectionEntry, key: 'heading' | 'body', locale: string) =>
  String((locale === 'zh' ? s[key] : s[`${key}_${locale}` as keyof SectionEntry]) ?? '');

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* 转义后再处理 **粗体**——转义不影响星号，顺序安全 */
const inline = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

/* 段内单换行保留为 <br>，与原「教育背景」等多行段落一致 */
const para = (block: string) =>
  `<p>${block.split('\n').map((l) => inline(l.trim())).filter(Boolean).join('<br>\n  ')}</p>`;

const blocks = (body: string) =>
  body.replace(/\r\n/g, '\n').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);

const lines = (body: string) =>
  body.replace(/\r\n/g, '\n').split('\n').map((l) => l.trim()).filter(Boolean);

function renderBody(type: SectionEntry['type'], body: string, heading: string, locale: string) {
  if (type === 'image') {
    /* 图片路径不走 inline（不该有粗体），但仍需转义引号防属性截断 */
    return `<figure class="photo-band">\n    <img src="${esc(body.trim())}" alt="${esc(heading)}" loading="lazy">\n  </figure>`;
  }
  if (type === 'keywords') {
    /* 中英文字距沿用各自原值 */
    const ls = locale === 'zh' ? '.14em' : '.1em';
    return `<p class="muted" style="letter-spacing:${ls};">${inline(body.trim())}</p>`;
  }
  if (type === 'lede') {
    return `<p class="lede">${inline(body.trim())}</p>`;
  }
  if (type === 'tags') {
    const parts = lines(body).map(inline);
    /* 中文靠 .home-sub span 的 nowrap 防止词内断行；
     * 英文词组本就能在空格处断行，包 span 反而会在窄屏溢出——保持纯文本 */
    return locale === 'en'
      ? parts.join(' · ')
      : parts.map((p) => `<span>${p}</span>`).join(' · ');
  }
  if (type === 'list') {
    const li = lines(body).map((l) => {
      const [main, small] = l.split('||');
      return small !== undefined
        ? `    <li>${inline(main.trim())}<small>${inline(small.trim())}</small></li>`
        : `    <li>${inline(l)}</li>`;
    });
    return `<ul>\n${li.join('\n')}\n  </ul>`;
  }
  if (type === 'work') {
    return blocks(body).map((b) => {
      const [title = '', meta = '', ...rest] = lines(b);
      const desc = rest.length ? `\n    <p>${inline(rest.join(' '))}</p>` : '';
      return `<div class="work-item">\n    <h3>${inline(title)}</h3>\n    <p class="meta">${inline(meta)}</p>${desc}\n  </div>`;
    }).join('\n  ');
  }
  return blocks(body).map(para).join('\n  ');
}

/* 单个区块 → HTML；该语言无正文则返回空串（调用方据此跳过） */
export function renderSection(s: SectionEntry, locale: string) {
  const body = field(s, 'body', locale);
  /* 图片区块不分语言，两边共用同一张 */
  const effective = s.type === 'image' ? s.body : body;
  if (!effective.trim()) return '';
  const heading = field(s, 'heading', locale).trim();
  const head = heading && s.type !== 'image' ? `<h2>${inline(heading)}</h2>\n  ` : '';
  return head + renderBody(s.type, effective, heading || s.heading || '', locale);
}

/* 取某页某类型的第一个区块，只返回正文 HTML（不含 h2 和外层容器）。
 * 供首页这类「把一小段内容塞进既有标签里」的场景用；无数据返回 null，调用方回落原文案。 */
export function renderInline(
  items: SectionEntry[], page: string, type: SectionEntry['type'], locale: string,
) {
  const s = items.find((i) => i.page === page && i.type === type);
  if (!s) return null;
  const body = field(s, 'body', locale);
  if (!body.trim()) return null;
  return renderBody(type, body, '', locale);
}

/* cls：外层容器 class，默认 about 页的单栏排版；主要业绩页顶部用 `container wide page-intro`
 * 与下方业绩墙同宽、h2 与「刑事辩护」等一级分类标题同级样式（见 site.css .page-intro） */
export function renderSections(
  items: SectionEntry[], page: string, locale: string, cls = 'container prose',
) {
  const html = items
    .filter((s) => s.page === page)
    .map((s) => renderSection(s, locale))
    .filter(Boolean)
    .join('\n\n  ');
  return html ? `\n<div class="${cls}" data-reveal>\n  ${html}\n</div>\n` : '';
}
