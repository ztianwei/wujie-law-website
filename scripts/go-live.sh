#!/usr/bin/env bash
# wujielaw.com 正式上线一键脚本（ICP 备案通过后执行一次，可重复执行）
#
#   用法：./scripts/go-live.sh            # 全流程
#         ./scripts/go-live.sh --no-sync  # 跳过「从 Vercel 同步数据」（已切换后勿再同步，否则覆盖 ECS 新内容）
#
# 步骤：
#   1. DNS：www.wujielaw.com A → ECS（@ 记录已加）
#   2. 安全组放行 80/443
#   3. 本地构建并部署到 ECS（deploy-ecs.sh）
#   4. 从 Vercel 同步最新内容数据到 ECS（--no-sync 跳过）
#   5. 服务器上签证书 + 写 nginx 正式配置（scripts/ecs-enable-https.sh）
#   6. 验证 https 各页；通过后关闭 8080 测试口（安全组规则 + nginx 测试配置）
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
AL=./scripts/al
HOST=root@8.130.133.182
IP=8.130.133.182
KEY="$HOME/.ssh/wujie-ecs.pem"
SSH="ssh -i $KEY -o StrictHostKeyChecking=no $HOST"
SG=sg-0jliqnlde9zsh2ax61c0
REGION=cn-wulanchabu
SYNC=1
[[ "${1:-}" == "--no-sync" ]] && SYNC=0

echo "==> 1. DNS 解析"
for rr in @ www; do
  if $AL alidns DescribeDomainRecords --DomainName wujielaw.com --Type A --region cn-hangzhou \
      | tr -d ' \t' | grep -q "\"RR\":\"$rr\""; then
    echo "   $rr 已存在"
  else
    $AL alidns AddDomainRecord --DomainName wujielaw.com --RR "$rr" --Type A --Value $IP --TTL 600 --region cn-hangzhou | grep RecordId
  fi
done

echo "==> 2. 安全组放行 80/443"
rules=$($AL ecs DescribeSecurityGroupAttribute --RegionId $REGION --SecurityGroupId $SG)
for p in 80 443; do
  if grep -q "\"PortRange\": \"$p/$p\"" <<<"$rules"; then
    echo "   $p 已放行"
  else
    $AL ecs AuthorizeSecurityGroup --RegionId $REGION --SecurityGroupId $SG \
      --IpProtocol tcp --PortRange $p/$p --SourceCidrIp 0.0.0.0/0 --Description "web $p" >/dev/null && echo "   $p 已放行"
  fi
done

echo "==> 3. 构建并部署到 ECS"
BASE_URL="http://$IP:8080" ./scripts/deploy-ecs.sh

if [[ $SYNC -eq 1 ]]; then
  echo "==> 4. 从 Vercel 同步最新内容数据"
  python3 scripts/migrate-to-local.py
else
  echo "==> 4. 跳过数据同步（--no-sync）"
fi

echo "==> 5. 证书 + nginx 正式配置"
$SSH 'bash -s' < scripts/ecs-enable-https.sh

echo "==> 6. 验证 https://wujielaw.com"
fail=0
for p in / /practice /videos /en /ja /admin /api/videos /uploads/; do
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "https://wujielaw.com$p")
  printf "   %-14s %s\n" "$p" "$code"
  case "$p" in /uploads/) ;; *) [[ "$code" == "200" ]] || fail=1 ;; esac
done
for u in http://wujielaw.com/ https://www.wujielaw.com/practice; do
  loc=$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' --max-time 20 "$u")
  echo "   $u → $loc"
done
curl -s https://wujielaw.com/ | grep -o '京ICP备[0-9]*号' | head -1 | sed 's/^/   页脚备案号：/'

if [[ $fail -ne 0 ]]; then
  echo "有页面非 200，保留 8080 测试口，请检查后再手动清理" >&2
  exit 1
fi

echo "==> 7. 关闭 8080 测试口"
$AL ecs RevokeSecurityGroup --RegionId $REGION --SecurityGroupId $SG \
  --IpProtocol tcp --PortRange 8080/8080 --SourceCidrIp 0.0.0.0/0 >/dev/null && echo "   安全组 8080 已移除"
$SSH 'rm -f /etc/nginx/conf.d/wujie-test.conf && nginx -t -q && systemctl reload nginx && echo "   nginx 测试配置已删除"'

echo
echo "上线完成：https://wujielaw.com"
echo "后续：30 日内到 beian.mps.gov.cn 做公安联网备案；以后发版用 ./scripts/deploy-ecs.sh（默认验证 https://wujielaw.com）"
