#!/usr/bin/env bash
# 在 ECS 上执行（由 go-live.sh 通过 ssh bash -s 推送）：
#   1. 写 wujielaw.com 的 80 端口 nginx 配置（ACME 验证 + 反代）
#   2. acme.sh HTTP-01 签 wujielaw.com + www 证书（Let's Encrypt），装到 /etc/nginx/ssl
#   3. 写最终配置：80 → 301 https；443 反代 Next 应用；www → 裸域
# 幂等：证书已存在则跳过签发，只刷新配置。
set -euo pipefail
DOMAIN=wujielaw.com
ACME_ROOT=/var/www/acme
SSL_DIR=/etc/nginx/ssl
CONF=/etc/nginx/conf.d/wujielaw.conf
ACME=/root/.acme.sh/acme.sh

mkdir -p "$ACME_ROOT/.well-known/acme-challenge" "$SSL_DIR"
chmod 700 "$SSL_DIR"

# 两个配置共用的应用反代段
APP_BLOCK='
    client_max_body_size 64m;

    # 后台上传的图片由 nginx 直接 serve（数据目录在 app 之外，不受部署覆盖）
    location /uploads/ {
        alias /var/www/wujie-data/uploads/;
        expires 30d;
        add_header Cache-Control "public";
        access_log off;
    }

    location / {
        proxy_pass http://[::1]:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;

        # 应用未启动时回落占位页
        proxy_intercept_errors on;
        error_page 502 504 = @placeholder;
    }

    location @placeholder {
        root /var/www/wujie/fallback;
        try_files /placeholder.html =502;
    }
'

write_phase1() {
cat > "$CONF" <<NGX
# wujielaw.com — 阶段 1（证书签发前）：80 端口直接服务 + ACME 验证目录
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN www.$DOMAIN;

    access_log /var/log/nginx/wujielaw-access.log;
    error_log  /var/log/nginx/wujielaw-error.log;

    location ^~ /.well-known/acme-challenge/ {
        root $ACME_ROOT;
        default_type text/plain;
    }
$APP_BLOCK
}
NGX
}

write_final() {
cat > "$CONF" <<NGX
# wujielaw.com — 正式配置（由 scripts/ecs-enable-https.sh 生成）
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN www.$DOMAIN;

    location ^~ /.well-known/acme-challenge/ {
        root $ACME_ROOT;
        default_type text/plain;
    }
    location / {
        return 301 https://$DOMAIN\$request_uri;
    }
}

# www → 裸域
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name www.$DOMAIN;

    ssl_certificate     $SSL_DIR/$DOMAIN.pem;
    ssl_certificate_key $SSL_DIR/$DOMAIN.key;
    include /etc/nginx/snippets/wujielaw-ssl.conf;

    return 301 https://$DOMAIN\$request_uri;
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name $DOMAIN;

    ssl_certificate     $SSL_DIR/$DOMAIN.pem;
    ssl_certificate_key $SSL_DIR/$DOMAIN.key;
    include /etc/nginx/snippets/wujielaw-ssl.conf;
    add_header Strict-Transport-Security "max-age=15552000" always;

    access_log /var/log/nginx/wujielaw-access.log;
    error_log  /var/log/nginx/wujielaw-error.log;
$APP_BLOCK
}
NGX
}

mkdir -p /etc/nginx/snippets
cat > /etc/nginx/snippets/wujielaw-ssl.conf <<'SSL'
ssl_session_timeout 1d;
ssl_session_cache shared:WJSSL:10m;
ssl_session_tickets off;
ssl_protocols TLSv1.2 TLSv1.3;
ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-ECDSA-CHACHA20-POLY1305:ECDHE-RSA-CHACHA20-POLY1305;
ssl_prefer_server_ciphers off;
SSL

if [[ -s "$SSL_DIR/$DOMAIN.pem" && -s "$SSL_DIR/$DOMAIN.key" ]]; then
  echo "==> 证书已存在，跳过签发"
else
  echo "==> 阶段 1 配置（80 端口 + ACME）"
  write_phase1
  nginx -t && systemctl restart nginx   # reload 不会绑定新增的 listen 端口，必须 restart
  # 自检：经公网域名访问 ACME 目录（需安全组 80 已放行、DNS 已解析）
  echo ping > "$ACME_ROOT/.well-known/acme-challenge/ping"
  for h in $DOMAIN www.$DOMAIN; do
    code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "http://$h/.well-known/acme-challenge/ping" || true)
    echo "   $h ACME 自检 → $code"
    [[ "$code" == "200" ]] || { echo "错误：$h 的 80 端口不可达，检查 DNS 解析 / 安全组 80" >&2; exit 2; }
  done
  rm -f "$ACME_ROOT/.well-known/acme-challenge/ping"

  echo "==> 签发证书（Let's Encrypt, HTTP-01）"
  "$ACME" --set-default-ca --server letsencrypt >/dev/null
  "$ACME" --issue -d "$DOMAIN" -d "www.$DOMAIN" -w "$ACME_ROOT" --keylength ec-256
  "$ACME" --install-cert -d "$DOMAIN" --ecc \
    --key-file "$SSL_DIR/$DOMAIN.key" \
    --fullchain-file "$SSL_DIR/$DOMAIN.pem" \
    --reloadcmd "systemctl reload nginx"
  chmod 600 "$SSL_DIR/$DOMAIN.key"
fi

echo "==> 写正式配置（80→https，443 反代）"
write_final
nginx -t && systemctl restart nginx   # 443 是新端口，同样要 restart
# acme.sh 自动续期 cron
crontab -l 2>/dev/null | grep -q acme.sh || "$ACME" --install-cronjob >/dev/null
echo "==> 完成。证书到期："
openssl x509 -in "$SSL_DIR/$DOMAIN.pem" -noout -enddate
