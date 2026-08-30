#!/usr/bin/env bash
# 一键备份 SQLite 数据库（支持 Docker 方案 & 裸机方案自动识别）
#
# 用法：
#   bash deploy/backup-db.sh                 # 自动识别并备份到 ./backups/
#   bash deploy/backup-db.sh /mnt/nfs/backups # 自定义备份目录

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_ROOT"

BACKUP_DIR="${1:-$PROJECT_ROOT/backups}"
mkdir -p "$BACKUP_DIR"
STAMP="$(date +%Y%m%d_%H%M%S)"

# 1) 优先尝试 Docker 容器里的 /app/data 目录
DOCKER_DB_FILE=""
if command -v docker >/dev/null 2>&1 && docker compose ps backend >/dev/null 2>&1; then
  CANDIDATES=(
    "/app/data/prod.db"
    "/app/data/dev.db"
  )
  for f in "${CANDIDATES[@]}"; do
    if docker compose exec -T backend test -f "$f"; then
      DOCKER_DB_FILE="$f"
      break
    fi
  done
fi

if [[ -n "$DOCKER_DB_FILE" ]]; then
  OUT="$BACKUP_DIR/rms-docker-db-$STAMP.db"
  docker compose cp "backend:$DOCKER_DB_FILE" "$OUT"
  echo "✅ Docker 方案备份完成：$OUT（源：$DOCKER_DB_FILE）"

# 2) 其次尝试裸机部署的默认路径
else
  CANDIDATES=(
    "/opt/rms/data/prod.db"
    "/opt/rms/data/dev.db"
    "$PROJECT_ROOT/backend/dev.db"
    "$PROJECT_ROOT/data/prod.db"
  )
  FOUND=""
  for f in "${CANDIDATES[@]}"; do
    if [[ -f "$f" ]]; then
      FOUND="$f"; break
    fi
  done

  if [[ -z "$FOUND" ]]; then
    echo "!!! 没有找到 SQLite 文件。尝试的路径：${CANDIDATES[*]}"
    exit 1
  fi
  OUT="$BACKUP_DIR/rms-baremetal-db-$STAMP.db"
  cp -a "$FOUND" "$OUT"
  echo "✅ 裸机方案备份完成：$OUT（源：$FOUND）"
fi

# 3) 可选：gzip 压缩 + 保留最近 30 份
gzip -f "$OUT"
echo "✅ 压缩后：$OUT.gz"

ls -1t "$BACKUP_DIR"/rms-*-db-*.db.gz 2>/dev/null | tail -n +31 | xargs -r rm -f
echo "🧹 已只保留最近 30 份备份"

ls -lah "$BACKUP_DIR" | tail
