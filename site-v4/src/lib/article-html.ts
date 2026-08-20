/* 文章正文 HTML 的服务端处理：消毒（白名单）、提取站内上传图片、转纯文本摘要。
 * 只在 Route Handler / Server Component 里用，不要 import 到客户端。 */
import sanitizeHtml from 'sanitize-html';

/* 允许的标签：对应后台 Tiptap 编辑器能产出的全部结构，再多就是粘贴带进来的垃圾 */
const ALLOWED_TAGS = [
  'p', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 's', 'a', 'br', 'hr',
  'ul', 'ol', 'li', 'blockquote', 'img', 'figure', 'figcaption', 'code', 'pre',
];

export function sanitizeArticleHtml(input: unknown): string {
  const html = String(input ?? '');
  if (!html.trim()) return '';
  const out = sanitizeHtml(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ['href', 'target', 'rel', 'title'],
      img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
      '*': ['style'],
    },
    /* 只放行对齐；其余内联样式（公众号粘贴带来的字体/颜色/尺寸）全部丢弃，统一走站点排版 */
    allowedStyles: { '*': { 'text-align': [/^(left|right|center|justify)$/] } },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: { img: ['http', 'https'] },
    /* 站内相对路径 /uploads/… 需要放行 */
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          /* 外链统一新窗口 + noopener；站内锚点保持原样 */
          ...(attribs.href && /^https?:/i.test(attribs.href)
            ? { target: '_blank', rel: 'noopener noreferrer' } : {}),
        },
      }),
      img: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, loading: 'lazy' },
      }),
    },
    /* 丢掉空段落（Tiptap 连按回车产生的 <p></p>）；只含图片/换行的段落 mediaChildren 非空，保留 */
    exclusiveFilter: (frame) =>
      frame.tag === 'p' && !frame.text.trim() && !(frame.mediaChildren || []).length,
  });
  return out.trim();
}

/* 从正文里提取站内上传图片（/uploads/… 或 Vercel Blob URL），用于删除条目/替换正文时清理文件 */
export function extractUploadedImages(html: unknown): string[] {
  const s = String(html ?? '');
  const out = new Set<string>();
  const re = /src="([^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    const u = m[1];
    if (u.startsWith('/uploads/') || u.includes('.blob.vercel-storage.com/')) out.add(u);
  }
  return [...out];
}

/* 纯文本摘要（meta description 用） */
export function htmlToText(html: unknown, max = 140): string {
  const t = String(html ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
  return t.length > max ? t.slice(0, max - 1) + '…' : t;
}
