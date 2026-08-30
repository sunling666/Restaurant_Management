#!/usr/bin/env bash
# 本地预构建打包脚本（解决问题：服务器只有 1C2G、Vite build 会 OOM / 构建 20 分钟）
#
# 用法：
#   1) 在本地（Windows WSL / macOS / Linux）执行：bash deploy/build-local-tarball.sh
#      Windows 没有 bash 的话，就手动执行脚本里 2,3,4 步（npm ci && npm run build）再 7zip 打包
#   2) 得到 deploy/releases/rms-build-YYYYmmdd_HHMMSS.tar.gz
#   3) 上传到服务器：scp deploy/releases/*.tar.gz ubuntu@IP:/tmp/
#   4) 服务器上解压到 /opt/rms，然后正常跑 deploy-docker.sh 或 deploy-baremetal.sh 即可（dist 已有，不会再 build）

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_ROOT"

STAMP="$(date +%Y%m%d_%H%M%S)"
RELEASE_DIR="$SCRIPT_DIR/releases"
mkdir -p "$RELEASE_DIR"

echo "===== [1/5] 清理旧 dist ====="
rm -rf backend/dist frontend/dist backend/node_modules frontend/node_modules

echo "===== [2/5] 后端依赖 + Prisma generate + tsc ====="
(
  cd backend
  npm ci --no-audit --no-fund
  npx prisma generate
  npm run build
  echo "  backend/dist:"
  ls -la dist/ | head -n 20
)

echo "===== [3/5] 前端依赖 + Vite build（production，sourcemap 已禁用） ====="
(
  cd frontend
  npm ci --no-audit --no-fund
  npm run build
  echo "  frontend/dist:"
  ls -la dist/ dist/assets 2>/dev/null | head -n 30
)

echo "===== [4/5] 打包（排除 node_modules、.env、*.db、各种日志）====="
OUT="$RELEASE_DIR/rms-build-$STAMP.tar.gz"
tar --exclude='node_modules' \
    --exclude='*/node_modules' \
    --exclude='*.db' \
    --exclude='.env' \
    --exclude='.env.*.local' \
    --exclude='*.log' \
    --exclude='logs' \
    --exclude='coverage' \
    -czf "$OUT" \
    backend/dist \
    backend/prisma \
    backend/package.json \
    backend/package-lock.json \
    backend/Dockerfile \
    frontend/dist \
    frontend/package.json \
    frontend/package-lock.json \
    frontend/Dockerfile \
    frontend/nginx.conf \
    docker-compose.yml \
    .env.example \
    deploy \
    docs

echo "===== [5/5] 产物信息 ====="
ls -lh "$OUT"
echo ""
echo "✅ 已生成：$OUT"
echo "   上传：scp $OUT ubuntu@服务器IP:/tmp/"
echo "   服务器：mkdir -p /opt/rms && cd /opt/rms && tar -xzf /tmp/$(basename "$OUT") && ls"
