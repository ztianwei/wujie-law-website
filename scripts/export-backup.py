#!/usr/bin/env python3
"""武婕网站内容全量导出/备份脚本。

导出 8 个内容集合的 JSON + Blob 上的图片到本地目录，
既作定期备份，也是迁移阿里云的数据包。

用法：
  python3 scripts/export-backup.py            # 导出到 backup/<今天日期>/
  python3 scripts/export-backup.py /some/dir  # 指定输出目录

依赖：site-v4/.env.local 里的 ADMIN_PASS（读取 consults 集合用）。
说明：早期 178 张视频封面在代码仓库 site-v4/public/assets/covers/ 内（git 已含），
本脚本只下载 Blob 上的图片（后台上传的封面/配图）。
"""
import json
import os
import re
import subprocess
import sys
from datetime import date

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://wj2.313818.xyz'
PUBLIC_COLS = ['videos', 'articles', 'qa', 'cases', 'media', 'mediathemes', 'quotes', 'sections']
# URL 在 JSON 串里紧跟 `","key":...`，末尾不能用 \S+ 贪婪匹配
BLOB_RE = re.compile(r'https://[a-z0-9]+\.public\.blob\.vercel-storage\.com/([^"\s\\]+)')


def curl(url, post_json=None):
    cmd = ['curl', '-sf', url]
    if post_json is not None:
        cmd += ['-X', 'POST', '-H', 'Content-Type: application/json', '-d',
                json.dumps(post_json, ensure_ascii=False)]
    r = subprocess.run(cmd, capture_output=True)
    if r.returncode != 0:
        raise RuntimeError(f'curl 失败: {url}')
    return r.stdout


def read_admin_pass():
    env = os.path.join(BASE, 'site-v4', '.env.local')
    with open(env) as f:
        for line in f:
            if line.startswith('ADMIN_PASS='):
                return line.split('=', 1)[1].strip().strip('"')
    raise RuntimeError('site-v4/.env.local 里找不到 ADMIN_PASS')


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(BASE, 'backup', date.today().isoformat())
    data_dir = os.path.join(out, 'data')
    img_dir = os.path.join(out, 'images')
    os.makedirs(data_dir, exist_ok=True)

    manifest = {'date': date.today().isoformat(), 'source': SITE, 'collections': {}, 'images': 0}
    blob_urls = set()

    # 1) 公开集合
    for col in PUBLIC_COLS:
        raw = curl(f'{SITE}/api/{col}')
        items = json.loads(raw)
        with open(os.path.join(data_dir, f'{col}.json'), 'w') as f:
            json.dump(items, f, ensure_ascii=False, indent=1)
        manifest['collections'][col] = len(items)
        for m in BLOB_RE.finditer(raw.decode()):
            blob_urls.add(m.group(0).rstrip('",'))
        print(f'  {col}: {len(items)} 条')

    # 2) consults（含联系方式，走密码接口）
    pw = read_admin_pass()
    d = json.loads(curl(f'{SITE}/api/manage', {'pass': pw, 'op': 'list', 'col': 'consults'}))
    items = d.get('items', [])
    with open(os.path.join(data_dir, 'consults.json'), 'w') as f:
        json.dump(items, f, ensure_ascii=False, indent=1)
    manifest['collections']['consults'] = len(items)
    print(f'  consults: {len(items)} 条')

    # 3) Blob 图片（按原路径落盘，方便迁移时改写 URL）
    for url in sorted(blob_urls):
        path = BLOB_RE.match(url).group(1)
        dest = os.path.join(img_dir, path)
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        with open(dest, 'wb') as f:
            f.write(curl(url))
        manifest['images'] += 1
    print(f'  Blob 图片: {manifest["images"]} 张')

    with open(os.path.join(out, 'manifest.json'), 'w') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    print(f'\n导出完成: {out}')


if __name__ == '__main__':
    main()
