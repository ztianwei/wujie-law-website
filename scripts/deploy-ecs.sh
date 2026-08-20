#!/usr/bin/env bash
# 部署 site-v4 到阿里云 ECS（乌兰察布）
#
#   用法：./scripts/deploy-ecs.sh [--skip-build]
#
# 流程：本地 build standalone → rsync 三部分产物 → pm2 restart
# 服务器内存仅 1.8G，不能在服务器上跑 Next 构建，必须本地构建后传产物。
set -euo pipefail

HOST=root@8.130.133.182
KEY="$HOME/.ssh/wujie-ecs.pem"
REMOTE=/var/www/wujie/app
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/../site-v4" && pwd)"
SSH_CMD="ssh -i $KEY -o StrictHostKeyChecking=no"

cd "$SRC"

if [[ "${1:-}" != "--skip-build" ]]; then
  echo "==> 构建 standalone"
  npm run build
fi

[[ -f .next/standalone/server.js ]] || {
  echo "错误：.next/standalone 不存在，检查 next.config.ts 是否有 output: 'standalone'" >&2
  exit 1
}

echo "==> 同步产物到 $HOST"
# standalone 运行时（含精简 node_modules）
# 必须 exclude：standalone 里不含 static/public，不排除的话 --delete 会把它们删掉，
# 导致每次部署都要全量重传 38M。
# Turbopack 对 storage.ts 里基于环境变量的 path.join 无法静态分析，会保守地把整个项目
# 纳入 NFT trace，导致 standalone 混入 src/、tsconfig 等运行时用不到的文件（约 16M）。
# turbopackIgnore 注释在当前版本无效，故在部署侧排除——服务器上也不该有源码。
rsync -az --delete --exclude='/.next/static' --exclude='/public' \
  --exclude='/src' --exclude='/next.config.ts' --exclude='/package-lock.json' \
  --exclude='/tsconfig.json' --exclude='/tsconfig.tsbuildinfo' --exclude='/eslint.config.mjs' \
  --exclude='/postcss.config.mjs' --exclude='/components.json' \
  --exclude='/README.md' --exclude='/AGENTS.md' --exclude='/CLAUDE.md' \
  -e "$SSH_CMD" .next/standalone/ "$HOST:$REMOTE/"
# 静态资源与 public 需单独拷贝（standalone 不含）
rsync -az --delete -e "$SSH_CMD" .next/static/ "$HOST:$REMOTE/.next/static/"
rsync -az --delete -e "$SSH_CMD" public/ "$HOST:$REMOTE/public/"

# 运行时变量存在 app 目录之外（/var/www/wujie/.env），不受 --delete 影响；缺失时才补
$SSH_CMD "$HOST" "test -f /var/www/wujie/.env" || {
  echo "==> 服务器缺 .env，从本地 .env.local 补齐"
  grep -E '^(BLOB_READ_WRITE_TOKEN|ADMIN_PASS)=' .env.local |
    $SSH_CMD "$HOST" "cat > /var/www/wujie/.env && chmod 600 /var/www/wujie/.env"
}

echo "==> 重启应用"
$SSH_CMD "$HOST" 'pm2 restart wujie --update-env >/dev/null 2>&1; sleep 4; pm2 list | grep -E "wujie|status"'

echo "==> 验证"
BASE_URL="${BASE_URL:-https://wujielaw.com}"   # 上线前可传 BASE_URL=http://8.130.133.182:8080
for p in / /practice /videos /admin /api/videos; do
  code=$(curl -s -o /dev/null -w "%{http_code}" --connect-timeout 15 "$BASE_URL$p")
  printf "  %-14s %s\n" "$p" "$code"
done

echo "完成：$BASE_URL/"
