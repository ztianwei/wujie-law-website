#!/usr/bin/env python3
"""把 site-v4/src/content/pages.ts 里 about 页的静态 HTML 拆成可编辑区块。

产出 sections 集合的导入数据（backup/sections-about.json），供 /api/manage
的 op:import 写入。一次性迁移脚本，之后内容以 Blob 里的 sections 为准。

拆分规则：<h2> 开启一个区块，其后的 p / ul / work-item 归入该区块；
<h2> 之前的 lede / 关键词行 / 人像图各自独立成块。
中英文按顺序 1:1 配对，英文多出的页首 lede 单独成块（中文侧留空不渲染）。

用法：python3 scripts/extract-about-sections.py [--check]
  --check 只打印摘要不写文件
"""
import html as htmllib
import json
import os
import re
import sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES_TS = os.path.join(BASE, 'site-v4', 'src', 'content', 'pages.ts')
OUT = os.path.join(BASE, 'backup', 'sections-about.json')


def load_about():
    """从 pages.ts 取出 about 的 zh / en 两段 HTML（JSON 字符串字面量）。"""
    src = open(PAGES_TS, encoding='utf-8').read()
    # PAGE_TITLES 里也有 "about": {，必须从 PAGE_HTML 声明之后开始找
    start = src.index('"about": {', src.index('export const PAGE_HTML'))
    out = {}
    for lang in ('zh', 'en'):
        m = re.compile(r'"%s":\s*(")' % lang).search(src, start)
        i = m.start(1)
        # 从起始引号扫到未转义的收尾引号，交给 json 解析转义序列
        j = i + 1
        while True:
            if src[j] == '\\':
                j += 2
                continue
            if src[j] == '"':
                break
            j += 1
        out[lang] = json.loads(src[i:j + 1])
    return out


def text_of(frag):
    """标签内文本 → 纯文本：<strong> 转 **粗体**，<br> 转换行，实体解码。"""
    s = re.sub(r'<strong>(.*?)</strong>', r'**\1**', frag, flags=re.S)
    s = re.sub(r'<br\s*/?>', '\n', s)
    s = re.sub(r'<[^>]+>', '', s)
    s = htmllib.unescape(s)
    s = '\n'.join(ln.strip() for ln in s.split('\n')).strip()
    # <br> 后原本就跟着源码换行，会多出空行；单个元素内部不存在分段，压回单换行
    return re.sub(r'\n{2,}', '\n', s)


def parse(doc):
    """HTML → [{type, heading, body}]，顺序即页面顺序。"""
    inner = re.search(r'<div class="container prose"[^>]*>(.*)</div>\s*$', doc, re.S).group(1)
    # 顶层元素按出现顺序取出
    pat = re.compile(
        r'<p class="lede">(?P<lede>.*?)</p>'
        r'|<p class="muted"[^>]*>(?P<kw>.*?)</p>'
        r'|<figure class="photo-band">\s*<img src="(?P<img>[^"]+)"[^>]*alt="(?P<alt>[^"]*)"'
        r'|<h2>(?P<h2>.*?)</h2>'
        r'|<div class="work-item">(?P<work>.*?)</div>'
        r'|<ul>(?P<ul>.*?)</ul>'
        r'|<p>(?P<p>.*?)</p>',
        re.S)
    secs = []
    cur = None
    for m in pat.finditer(inner):
        if m.group('lede') is not None:
            secs.append({'type': 'lede', 'heading': '', 'body': text_of(m.group('lede'))})
            cur = None
        elif m.group('kw') is not None:
            secs.append({'type': 'keywords', 'heading': '', 'body': text_of(m.group('kw'))})
            cur = None
        elif m.group('img') is not None:
            secs.append({'type': 'image', 'heading': htmllib.unescape(m.group('alt')),
                         'body': m.group('img')})
            cur = None
        elif m.group('h2') is not None:
            cur = {'type': 'para', 'heading': text_of(m.group('h2')), 'body': ''}
            secs.append(cur)
        elif cur is None:
            continue  # h2 之前的散装 <p>，前面已单独处理
        elif m.group('work') is not None:
            cur['type'] = 'work'
            title = re.search(r'<h3>(.*?)</h3>', m.group('work'), re.S)
            meta = re.search(r'<p class="meta">(.*?)</p>', m.group('work'), re.S)
            desc = re.findall(r'<p(?! class="meta")[^>]*>(.*?)</p>', m.group('work'), re.S)
            item = '\n'.join(filter(None, [
                text_of(title.group(1)) if title else '',
                text_of(meta.group(1)) if meta else '',
                text_of(desc[-1]) if desc else '',
            ]))
            cur['body'] = (cur['body'] + '\n\n' + item).strip()
        elif m.group('ul') is not None:
            cur['type'] = 'list'
            items = []
            for li in re.findall(r'<li>(.*?)</li>', m.group('ul'), re.S):
                sm = re.search(r'<small>(.*?)</small>', li, re.S)
                if sm:
                    main = li[:sm.start()]
                    items.append(f'{text_of(main)}||{text_of(sm.group(1))}')
                else:
                    items.append(text_of(li))
            cur['body'] = (cur['body'] + '\n' + '\n'.join(items)).strip()
        elif m.group('p') is not None:
            cur['body'] = (cur['body'] + '\n\n' + text_of(m.group('p'))).strip()
    return secs


def main():
    doc = load_about()
    zh, en = parse(doc['zh']), parse(doc['en'])
    print(f'中文区块 {len(zh)} 个 / 英文区块 {len(en)} 个')

    # 英文页首多一条 lede：单独成块，其余按顺序配对
    lead = []
    if en and en[0]['type'] == 'lede' and not (zh and zh[0]['type'] == 'lede'):
        lead = [en.pop(0)]
    if len(zh) != len(en):
        print(f'中英文区块数不一致（{len(zh)} vs {len(en)}），需人工对齐后再导入', file=sys.stderr)
        for i in range(max(len(zh), len(en))):
            a = zh[i]['heading'] if i < len(zh) else '—'
            b = en[i]['heading'] if i < len(en) else '—'
            print(f'  {i}: {a!r:40} | {b!r}', file=sys.stderr)
        sys.exit(1)

    out = []
    ts = 1786600000000  # 固定基数，key 稳定可重跑
    for e in lead:
        out.append({'key': str(ts), 'page': 'about', 'type': 'lede',
                    'heading': '', 'heading_en': '', 'body': '', 'body_en': e['body']})
        ts += 1
    for a, b in zip(zh, en):
        if a['type'] != b['type']:
            print(f'类型不一致：{a["heading"]!r} {a["type"]} vs {b["type"]}', file=sys.stderr)
            sys.exit(1)
        out.append({
            'key': str(ts), 'page': 'about', 'type': a['type'],
            'heading': a['heading'], 'heading_en': b['heading'],
            'body': a['body'], 'body_en': b['body'],
        })
        ts += 1

    # lede 排到最前（英文页首导语在关键词行之前）
    out.sort(key=lambda s: 0 if s['type'] == 'lede' else 1)
    for i, s in enumerate(out):
        head = s['heading'] or s['heading_en'] or '(无标题)'
        print(f'  {i + 1:2}. [{s["type"]:8}] {head:20} 中{len(s["body"]):5} / 英{len(s["body_en"]):5} 字')

    if '--check' in sys.argv:
        return
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(f'\n已写出 {len(out)} 个区块: {OUT}')


if __name__ == '__main__':
    main()
