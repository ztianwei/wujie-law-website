#!/usr/bin/env python3
"""把 site-v2/data/videos.json 全量导入线上 Blob 视频索引（op: import 整体替换）。
用法: python3 migrate-index.py <管理密码>
抓虫脚本(douyin-sync)若以后启用并更新了 videos.json，重跑本脚本即可同步到线上。"""
import json, sys, os, subprocess, tempfile

BASE = os.path.dirname(os.path.abspath(__file__))
VIDEOS = os.path.join(BASE, "../site-v2/data/videos.json")
API = "https://wj2.313818.xyz/api/manage"

password = sys.argv[1] if len(sys.argv) > 1 else ""
if not password:
    sys.exit("用法: python3 migrate-index.py <管理密码>")

raw = json.load(open(VIDEOS, encoding="utf-8"))
items = [{
    "key": str(v["id"]),
    "id": str(v["id"]),
    "href": f"https://www.douyin.com/video/{v['id']}",
    "title": v.get("title") or "",
    "cover": f"assets/covers/{v['id']}.jpg" if v.get("cover") else "",
} for v in raw]

# 系统 curl 自带根证书；python.org 的 Python 默认缺证书会 SSL 报错
with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
    json.dump({"pass": password, "op": "import", "col": "videos", "items": items}, f)
    payload = f.name
out = subprocess.run(["curl", "-s", "-X", "POST", API,
                      "-H", "Content-Type: application/json", "--data-binary", f"@{payload}"],
                     capture_output=True, text=True)
os.unlink(payload)
print(out.stdout or out.stderr)
