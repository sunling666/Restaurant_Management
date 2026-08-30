#!/usr/bin/env bash
# Ubuntu 22.04 / 20.04 一键安装 Docker Engine + docker compose plugin（阿里云 / 腾讯云通用）
# 用法：sudo bash deploy/install-docker-ubuntu.sh

set -euo pipefail

export DEBIAN_FRONTEND=noninteractive

if [[ "$(id -u)" -ne 0 ]]; then
  echo "!!! 请用 sudo 或 root 运行本脚本" >&2
  exit 1
fi

echo "[1/5] 卸载可能存在的旧包..."
for pkg in docker.io docker-doc docker-compose docker-compose-v2 podman-docker containerd runc; do
  apt-get remove -y "$pkg" >/dev/null 2>&1 || true
done

echo "[2/5] 准备 Docker 官方仓库..."
apt-get update -qq
apt-get install -y ca-certificates curl gnupg lsb-release >/dev/null
install -m 0755 -d /etc/apt/keyrings
rm -f /etc/apt/keyrings/docker.gpg
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor --yes -o /etc/apt/keyrings/docker.gpg
chmod a+r /etc/apt/keyrings/docker.gpg

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  | tee /etc/apt/sources.list.d/docker.list > /dev/null

echo "[3/5] 安装 Docker Engine / containerd / compose plugin..."
apt-get update -qq
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin >/dev/null

echo "[4/5] 服务启动 & 开机自启..."
systemctl enable --now docker
systemctl enable --now containerd

# 让当前用户组免 sudo（执行完需要重新登录）
CUR_USER="${SUDO_USER:-$(logname 2>/dev/null || echo root)}"
if [[ "$CUR_USER" != "root" ]]; then
  usermod -aG docker "$CUR_USER" || true
  echo "   => 用户 $CUR_USER 已加入 docker 组，**请退出 SSH 再重新登录一次**生效。"
fi
# root 也加一下，方便直接操作
usermod -aG docker root >/dev/null 2>&1 || true

echo "[5/5] 安装信息摘要:"
docker --version
docker compose version
systemctl is-active docker
