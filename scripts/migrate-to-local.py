#!/usr/bin/env python3
"""把内容数据从 Vercel Blob 迁移到 ECS 的本地文件存储。

做三件事：
  1. 从源站拉全部 9 个集合（consults 走密码接口）
  2. 下载数据里引用的 Blob 图片，并把 URL 改写成 /uploads/covers/<file>
  3. 通过 ssh 推送到 ECS 的 DATA_DIR（idx/<col>.json + uploads/covers/）

用法：
  python3 scripts/migrate-to-local.py              # 从 wj2.313818.xyz 迁移
  python3 scripts/migrate-to-local.py --dry-run    # 只拉取和改写，不推送

迁移后 ECS 侧数据即与 Vercel 脱钩，两边各自独立演进——
正式切换前应重跑一次本脚本，把 Vercel 上最新内容同步过来。
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://wj2.313818.xyz'
HOST = 'root@8.130.133.182'
KEY = os.path.expanduser('~/.ssh/wujie-ecs.pem')
DATA_DIR = '/var/www/wujie-data'
PUBLIC_COLS = ['videos', 'articles', 'qa', 'cases', 'media', 'mediathemes', 'quotes', 'sections']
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


def ssh(cmd):
    return subprocess.run(['ssh', '-i', KEY, '-o', 'StrictHostKeyChecking=no', HOST, cmd],
                          capture_output=True, text=True, check=True).stdout


def read_admin_pass():
    with open(os.path.join(BASE, 'site-v4', '.env.local')) as f:
        for line in f:
            if line.startswith('ADMIN_PASS='):
                return line.split('=', 1)[1].strip().strip('"')
    raise RuntimeError('site-v4/.env.local 里找不到 ADMIN_PASS')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dry-run', action='store_true', help='只拉取改写，不推送到服务器')
    ap.add_argument('--site', default=SITE)
    args = ap.parse_args()

    work = tempfile.mkdtemp(prefix='wujie-migrate-')
    idx_dir = os.path.join(work, 'idx')
    img_dir = os.path.join(work, 'uploads', 'covers')
    os.makedirs(idx_dir)
    os.makedirs(img_dir)

    raws = {}
    print('拉取集合：')
    for col in PUBLIC_COLS:
        raw = curl(f'{args.site}/api/{col}').decode()
        raws[col] = raw
        print(f'  {col}: {len(json.loads(raw))} 条')

    d = json.loads(curl(f'{args.site}/api/manage',
                        {'pass': read_admin_pass(), 'op': 'list', 'col': 'consults'}))
    raws['consults'] = json.dumps(d.get('items', []), ensure_ascii=False)
    print(f'  consults: {len(d.get("items", []))} 条')

    # 下载 Blob 图片并改写 URL：manual/covers/x.jpg → /uploads/covers/x.jpg
    urls = set()
    for raw in raws.values():
        for m in BLOB_RE.finditer(raw):
            urls.add(m.group(0).rstrip('",'))
    print(f'\n转存 Blob 图片 {len(urls)} 张：')
    mapping = {}
    for url in sorted(urls):
        name = os.path.basename(BLOB_RE.match(url).group(1))
        with open(os.path.join(img_dir, name), 'wb') as f:
            f.write(curl(url))
        mapping[url] = f'/uploads/covers/{name}'
        print(f'  {name}')

    for col, raw in raws.items():
        for old, new in mapping.items():
            raw = raw.replace(old, new)
        remaining = BLOB_RE.findall(raw)
        if remaining:
            print(f'  ⚠ {col} 仍残留 {len(remaining)} 个 Blob URL')
        with open(os.path.join(idx_dir, f'{col}.json'), 'w') as f:
            f.write(raw)

    if args.dry_run:
        print(f'\n[dry-run] 产物在 {work}')
        return

    print(f'\n推送到 {HOST}:{DATA_DIR}')
    ssh(f'mkdir -p {DATA_DIR}/idx {DATA_DIR}/uploads/covers')
    subprocess.run(['rsync', '-az', '-e', f'ssh -i {KEY} -o StrictHostKeyChecking=no',
                    idx_dir + '/', f'{HOST}:{DATA_DIR}/idx/'], check=True)
    subprocess.run(['rsync', '-az', '-e', f'ssh -i {KEY} -o StrictHostKeyChecking=no',
                    img_dir + '/', f'{HOST}:{DATA_DIR}/uploads/covers/'], check=True)
    print(ssh(f'ls -1 {DATA_DIR}/idx | tr "\\n" " "; echo; du -sh {DATA_DIR}'))
    shutil.rmtree(work, ignore_errors=True)
    print('迁移完成')


if __name__ == '__main__':
    main()
