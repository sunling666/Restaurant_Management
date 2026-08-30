#!/usr/bin/env bash
# 裸机（非 Docker）一键部署：Node 20 + PM2 + Nginx + SQLite
# 适用：Ubuntu 22.04 / Ubuntu 20.04（阿里云 ECS / 腾讯云 CVM / 腾讯云轻量应用服务器通用）
#
# 前置：
#   1) 代码已在 /opt/rms 目录
#   2) root 或 sudo 权限执行
#   3) 先改 /opt/rms/.env，按 .env.example 填好 JWT_SECRET / FRONTEND_URL 等
#
# 用法：
#   sudo bash deploy/deploy-baremetal.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_ROOT"

if [[ "$(id -u)" -ne 0 ]]; then
  echo "!!! 请用 sudo 或 root 运行" >&2
  exit 1
fi

# 域名：若环境变量没传，会在后面 Nginx 配置里留占位。
DOMAIN="${DEPLOY_DOMAIN:-rms.example.com}"
APP_USER="${DEPLOY_USER:-ubuntu}"
APP_PORT=3001
WWW_DIR="/var/www/rms"
DATA_DIR="$PROJECT_ROOT/data"
LOG_DIR="$PROJECT_ROOT/logs"

mkdir -p "$DATA_DIR" "$LOG_DIR" "$WWW_DIR"
chown -R "$APP_USER":"$APP_USER" "$DATA_DIR" "$LOG_DIR" "$PROJECT_ROOT" 2>/dev/null || true

echo "===== [1/9] 安装基础依赖（curl / nginx / certbot） ====="
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y ca-certificates curl gnupg lsb-release nginx python3-certbot-nginx sqlite3 >/dev/null

echo "===== [2/9] 安装 Node.js 20（NodeSource 官方源） ====="
if ! command -v node >/dev/null 2>&1 || [[ "$(node -v | cut -d. -f1 | tr -d v)" -lt 20 ]]; then
  mkdir -p /etc/apt/keyrings
  curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg
  echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_20.x nodistro main" \
    > /etc/apt/sources.list.d/nodesource.list
  apt-get update -qq
  apt-get install -y nodejs >/dev/null
fi
node -v; npm -v

echo "===== [3/9] 全局 PM2（进程守护） ====="
if ! command -v pm2 >/dev/null 2>&1; then
  npm i -g pm2 --silent
  # 开机自启（忽略失败：不影响当前部署）
  pm2 startup systemd -u "$APP_USER" --hp "/home/$APP_USER" >/dev/null 2>&1 || true
fi

echo "===== [4/9] 构建后端（tsc + prisma generate + db push） ====="
cd "$PROJECT_ROOT/backend"
su "$APP_USER" -s /bin/bash -c "cd $PROJECT_ROOT/backend && npm ci --no-audit --no-fund 2>&1 | tail -n 20"
su "$APP_USER" -s /bin/bash -c "cd $PROJECT_ROOT/backend && npx prisma generate"
su "$APP_USER" -s /bin/bash -c "cd $PROJECT_ROOT/backend && npm run build"
su "$APP_USER" -s /bin/bash -c "cd $PROJECT_ROOT/backend && npx prisma db push"

echo "===== [5/9] 生成 PM2 ecosystem 并启动后端 ====="
cp -f "$PROJECT_ROOT/deploy/backend.ecosystem.config.cjs" "$PROJECT_ROOT/backend/ecosystem.config.cjs"
cd "$PROJECT_ROOT/backend"
pm2 delete rms-backend >/dev/null 2>&1 || true
su "$APP_USER" -s /bin/bash -c "cd $PROJECT_ROOT/backend && pm2 start ecosystem.config.cjs && pm2 save"
sleep 3
pm2 list

echo "===== [6/9] 构建前端（Vite）并把静态文件放到 /var/www/rms ====="
cd "$PROJECT_ROOT/frontend"
su "$APP_USER" -s /bin/bash -c "cd $PROJECT_ROOT/frontend && npm ci --no-audit --no-fund 2>&1 | tail -n 20"
su "$APP_USER" -s /bin/bash -c "cd $PROJECT_ROOT/frontend && npm run build"
rm -rf "$WWW_DIR"/*
cp -a "$PROJECT_ROOT/frontend/dist"/* "$WWW_DIR"/
chown -R www-data:www-data "$WWW_DIR"

echo "===== [7/9] 生成 Nginx 配置（SPA + /api 反代 + /invitation 反代） ====="
cat > /etc/nginx/sites-available/rms <<NGINX_EOF
server {
    listen 80;
    server_name $DOMAIN;

    root $WWW_DIR;
    index index.html;

    client_max_body_size 10m;

    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Permissions-Policy "camera=(), microphone=(), geolocation=()";

    location / {
        try_files \$uri \$uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:$APP_PORT/api/;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 60s;
        proxy_connect_timeout 10s;
    }

    location /invitation/ {
        proxy_pass http://127.0.0.1:$APP_PORT/invitation/;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    location ~* \.(?:js|css|jpg|jpeg|png|gif|svg|woff2?|ico)$ {
        expires 7d;
        add_header Cache-Control "public, max-age=604800, immutable";
        try_files \$uri =404;
    }
}
NGINX_EOF

# 避免 sites-enabled 里默认 default 抢端口
rm -f /etc/nginx/sites-enabled/default
if [[ ! -e /etc/nginx/sites-enabled/rms ]]; then
  ln -sf /etc/nginx/sites-available/rms /etc/nginx/sites-enabled/rms
fi
nginx -t
systemctl enable --now nginx
systemctl reload nginx

echo "===== [8/9] 健康检查 ====="
for i in {1..20}; do
  CODE=$(curl -s -o /dev/null -w "%{http_code}" "http://127.0.0.1:$APP_PORT/health" || true)
  if [[ "$CODE" == "200" ]]; then
    echo "  OK  backend /health = 200"
    break
  fi
  echo "  ... waiting backend ($i/20) got $CODE"
  sleep 2
done

echo "===== [9/9] 部署完成 ====="
echo ""
echo "✅ 后端：  pm2 logs rms-backend --lines 200"
echo "✅ 前端：  打开 http://$DOMAIN 或 http://$(hostname -I | awk '{print $1}') 先验收"
echo "✅ HTTPS：执行  certbot --nginx -d $DOMAIN   （需要域名先解析到服务器 IP）"
echo "✅ 种子管理员（首次需要）：su $APP_USER -c 'cd $PROJECT_ROOT/backend && npx tsx prisma/seed.ts'"
echo "✅ 数据备份：bash deploy/backup-db.sh"
