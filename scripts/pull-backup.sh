#!/usr/bin/env bash
# 把 ECS 上的每日备份拉回本地，解决「备份与数据同盘」的单点问题。
#
#   ./scripts/pull-backup.sh          # 增量拉取到 backup/ecs/
#   ./scripts/pull-backup.sh --verify # 拉完额外校验最新一份能否解开
#
# 服务器侧由 /etc/cron.d/wujie-backup 每日 03:30 生成，保留 30 天。
# backup/ 已在 .gitignore 内（含 PII，不入 git）。
set -euo pipefail

HOST=root@8.130.133.182
KEY="$HOME/.ssh/wujie-ecs.pem"
REMOTE=/var/backups/wujie/
LOCAL="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/backup/ecs"

mkdir -p "$LOCAL"
# 用 nullglob 数组统计，不走管道：pipefail 下 `ls 无匹配 | wc -l` 会判定整条管道失败而中断脚本
shopt -s nullglob
before=("$LOCAL"/wujie-*.tar.gz)

# 注意：macOS 自带 openrsync，不支持 --info/--stats 等 GNU rsync 选项，这里只用通用参数
rsync -az -e "ssh -i $KEY -o StrictHostKeyChecking=no" "$HOST:$REMOTE" "$LOCAL/"

after=("$LOCAL"/wujie-*.tar.gz)
(( ${#after[@]} == 0 )) && { echo "没有拉到任何备份"; exit 1; }

# 文件名含 YYYYmmdd-HHMM，glob 的字典序即时间序，最后一个就是最新
latest="${after[${#after[@]}-1]}"
echo "新增 $(( ${#after[@]} - ${#before[@]} )) 份，本地共 ${#after[@]} 份，最新：$(basename "$latest") ($(du -h "$latest" | cut -f1))"

if [[ "${1:-}" == "--verify" ]]; then
  tmp=$(mktemp -d)
  tar -xzf "$latest" -C "$tmp"
  echo "校验："
  for f in "$tmp"/var/www/wujie-data/idx/*.json; do
    printf "  %-14s %s 条\n" "$(basename "$f" .json)" \
      "$(python3 -c "import json;print(len(json.load(open('$f'))))")"
  done
  rm -rf "$tmp"
fi
