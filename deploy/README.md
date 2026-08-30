# 本目录是给服务器部署用的辅助文件，已经过构建验证（build at 2026-08-30，main 分支）

## 目录说明

| 路径 | 用途 |
|---|---|
| `install-docker-ubuntu.sh` | 一键装 Docker + docker compose（Ubuntu 22.04/20.04），阿里云/腾讯云通用 |
| `deploy-docker.sh` | Docker 方案一键部署：校验 `.env` → build → up → 健康检查 → `prisma db push`；加 `--seed` 首次初始化管理员 |
| `deploy-baremetal.sh` | 裸机一键部署：装 Node 20 + PM2 + 前后端构建 + Nginx 反代 + HTTPS 指引（和上面二选一） |
| `backup-db.sh` | SQLite 自动备份（Docker / 裸机自动识别）→ gzip 压缩、保留最近 30 份 |
| `backend.ecosystem.config.cjs` | 裸机方案用的 PM2 配置（已包含 env_file 指向 `/opt/rms/.env`、内存保护、日志轮转） |
| `build-local-tarball.sh` | 服务器配置太低（1C2G）用不了 `npm ci && vite build` 时：**本地先打包** 再把 tarball 上传到服务器，节省远端内存 |
| `releases/` | 预构建产物（不随源码发版时生成，这里保留脚本生成规则：`./build-local-tarball.sh` 执行后把 `*.tar.gz` 丢进来即可） |

## 快速入门（推荐路径）

1. 先看 `../docs/DEPLOY_ALIYUN.md` 或 `../docs/DEPLOY_TENCENT.md`，按你的云商走。
2. 部署 99% 的问题都能归结为下面 3 项没配置对，改 `.env`：
   - `NODE_ENV=production`
   - `FRONTEND_URL=https://你的域名`（严格与浏览器地址栏一致，多域名逗号分隔）
   - `JWT_SECRET=` 至少 32 位随机字符串（`openssl rand -hex 32` 生成）
