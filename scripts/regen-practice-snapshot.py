#!/usr/bin/env python3
"""按线上 /api/cases 数据 + 新二级分类渲染结构，重生成 pages.ts 里 practice 页 zh/en 静态快照。
渲染逻辑与 site-effects.ts 严格同构：一级分类大标题 → 二级分类居中标题 → 无徽章条目。"""
import json, html, subprocess, re

CASE_PRESET = ['刑事辩护', '非诉及资本市场', '民商事争议解决', '数据合规及其他']
SUB_PRESET = {'刑事辩护': ['职务犯罪类（省部级、厅局级要案、专案）', '最高院死刑核准/复核类', '经济犯罪类', '其他']}

def cat_idx(v):
    try: return CASE_PRESET.index(v.get('cat') or '')
    except ValueError: return len(CASE_PRESET)

def sub_idx(v):
    if not v.get('sub'): return 1 << 30
    subs = SUB_PRESET.get(v.get('cat') or '', [])
    try: return subs.index(v['sub'])
    except ValueError: return len(subs)

def group_adjacent(items, keyfn):
    out = []
    for v in items:
        k = keyfn(v)
        if out and out[-1][0] == k: out[-1][1].append(v)
        else: out.append((k, [v]))
    return out

def render(pool, en):
    parts = []
    ordered = sorted(pool, key=cat_idx)
    for cat, items in group_adjacent(ordered, lambda v: (v.get('cat_en') if en else v.get('cat')) or ''):
        if cat:
            parts.append(f'    <h2 class="case-cat-title">{html.escape(cat)}</h2>')
        for sub, grp in group_adjacent(sorted(items, key=sub_idx),
                                       lambda v: (v.get('sub_en') if en else v.get('sub')) or ''):
            if sub:
                parts.append(f'    <h3 class="case-group-sub">{html.escape(sub)}</h3>')
            parts.append('    <div class="case-group">')
            for v in grp:
                name = html.escape((v.get('name_en') if en else v.get('name')) or '')
                result = html.escape((v.get('result_en') if en else v.get('result')) or '')
                parts.append('      <article class="case-item">\n'
                             '        <div class="case-head">\n'
                             f'          <h3>{name}</h3>\n'
                             '        </div>\n'
                             f'        <p>{result}</p>\n'
                             '      </article>')
            parts.append('    </div>')
    inner = '\n'.join(parts)
    return ('\n<div class="container wide">\n  <div class="case-wall" data-reveal>\n'
            f'{inner}\n  </div>\n</div>\n')

raw = subprocess.run(['curl', '-s', 'https://wj2.313818.xyz/api/cases'],
                     capture_output=True, text=True).stdout
cases = json.loads(raw)
assert len(cases) == 56, len(cases)

zh = render(cases, en=False)
en = render([v for v in cases if v.get('name_en')], en=True)

path = 'src/content/pages.ts'
src = open(path).read()
lines = src.split('\n')
# 定位 practice 块的 zh/en 两行整行替换
pi = next(i for i, l in enumerate(lines) if l.strip() == '"practice": {')
assert lines[pi+1].lstrip().startswith('"zh":') and lines[pi+2].lstrip().startswith('"en":')
lines[pi+1] = '    "zh": %s,' % json.dumps(zh, ensure_ascii=False)
lines[pi+2] = '    "en": %s' % json.dumps(en, ensure_ascii=False)
open(path, 'w').write('\n'.join(lines))
print('zh len', len(zh), 'en len', len(en))
print('zh cats:', zh.count('case-cat-title'), 'subs:', zh.count('case-group-sub'), 'items:', zh.count('case-item'))
print('en cats:', en.count('case-cat-title'), 'subs:', en.count('case-group-sub'), 'items:', en.count('case-item'))
