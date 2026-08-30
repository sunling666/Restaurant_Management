#!/usr/bin/env bash
# 一键部署脚本（适用于：阿里云 ECS / 腾讯云轻量 / 腾讯云 CVM 等 Ubuntu 22.04 服务器）
#
# 使用前必做：
#   1) 已在服务器装好 Docker & docker compose plugin
#   2) 当前目录是项目根（包含 docker-compose.yml 和 .env.example）
#   3) 先手动复制一份 .env，把里面 JWT_SECRET / FRONTEND_URL / DATABASE_URL 改成生产值
#
# 用法示例：
#   sudo bash deploy/deploy-docker.sh        # 首次或更新代码后都执行这一条
#   sudo bash deploy/deploy-docker.sh --seed # 首次部署顺便初始化管理员与种子数据

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_ROOT"

export COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-rms}"

echo "===== [1/6] 检查 .env 是否存在 ====="
if [[ ! -f "$PROJECT_ROOT/.env" ]]; then
  echo "!!! 缺失 .env，请先：cp .env.example .env 后再编辑下列必填项："
  echo "     NODE_ENV=production"
  echo "     FRONTEND_URL=https://你的域名"
  echo "     JWT_SECRET=$(openssl rand -hex 32 2>/dev/null || echo '请改成 32+ 位随机字符串')"
  echo "     DATABASE_URL=file:/app/data/prod.db"
  exit 1
fi
echo "  OK  .env found"

echo "===== [2/6] 校验 .env 里的关键必填项（防止起不来） ====="
set +e
JWT_SECRET_LINE=$(grep -E '^JWT_SECRET=' "$PROJECT_ROOT/.env" | head -n1)
FRONTEND_URL_LINE=$(grep -E '^FRONTEND_URL=' "$PROJECT_ROOT/.env" | head -n1)
NODE_ENV_LINE=$(grep -E '^NODE_ENV=' "$PROJECT_ROOT/.env" | head -n1)
set -e

if [[ -z "$JWT_SECRET_LINE" || "$JWT_SECRET_LINE" == *"your-super-secret-jwt-key"* ]]; then
  echo "!!! JWT_SECRET 还是示例值或者为空。请修改 .env 再运行。"
  exit 1
fi

if [[ -z "$FRONTEND_URL_LINE" || "$FRONTEND_URL_LINE" == *"localhost"* ]]; then
  echo "!!! FRONTEND_URL 仍然是 localhost，生产必须改成真实域名（多个用逗号分隔）。"
  echo "    示例：FRONTEND_URL=https://rms.example.com"
  exit 1
fi

if [[ "$NODE_ENV_LINE" != *"production"* ]]; then
  echo "!!! NODE_ENV 必须是 production 才能走安全启动自检。已自动修正，继续。"
  if grep -qE '^NODE_ENV=' "$PROJECT_ROOT/.env"; then
    sed -i -E 's|^NODE_ENV=.*|NODE_ENV=production|' "$PROJECT_ROOT/.env"
  else
    echo "NODE_ENV=production" >> "$PROJECT_ROOT/.env"
  fi
fi

echo "  OK  配置校验通过"

echo "===== [3/6] 拉取 Docker 基础镜像并构建（第一次会比较慢） ====="
docker compose pull
docker compose build --no-cache

echo "===== [4/6] 启动服务（旧容器自动替换） ====="
docker compose up -d --remove-orphans

echo "===== [5/6] 等待容器就绪并打印健康信息 ====="
for i in {1..30}; do
  BACKEND_STATUS=$(docker compose exec -T backend sh -c 'wget -qO- http://127.0.0.1:3001/health 2>/dev/null || echo N/A' | head -c 200)
  if [[ "$BACKEND_STATUS" == *"ok"* ]]; then
    echo "  OK  backend /health = $BACKEND_STATUS"
    break
  fi
  echo "  ... waiting backend ($i/30)"
  sleep 3
done

docker compose ps
echo ""
echo "最近 200 行 backend 日志："
docker compose logs --tail=200 backend

if [[ "${1:-}" == "--seed" ]]; then
  echo "===== [6/6] 执行 Prisma schema 同步 + seed（首次部署用） ====="
  docker compose exec -T backend npx prisma db push --skip-generate
  docker compose exec -T backend npx tsx prisma/seed.ts
else
  echo "===== [6/6] 仅执行 Prisma db push（确保 schema 同步）；如需初始化管理员请追加 --seed ====="
  docker compose exec -T backend npx prisma db push --skip-generate
fi

echo ""
echo "✅ 部署完成。下一步："
echo "   1) 浏览器访问 http://服务器IP 或 https://你的域名（如果配了 HTTPS）"
echo "   2) 默认 admin 账号：admin / 1221（首次使用请立即改密码）"
echo "   3) 查看/导出 SQLite 备份：bash deploy/backup-db.sh"
