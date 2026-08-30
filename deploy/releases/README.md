# rms-build-*.tar.gz 预构建产物目录

> 目录里的 `*.tar.gz` 文件是**在本地高性能机器上提前打包好的部署包**，专门给"云服务器只有 1C2G、跑 `npm ci && vite build` 会被 OOM Kill 或要等半小时"的场景。
>
> 这份文件放在仓库里的好处：你拉了 main 分支下来不用再 npm ci / tsc / vite build，scp 到服务器解压后直接跑 `deploy/deploy-docker.sh` 或裸机脚本即可启动。

## 当前包含的预构建包

| 文件名 | 构建时间（提交） | 校验 |
|---|---|---|
| `rms-build-20260830_154707.tar.gz` | 2026-08-30（main 分支） | `tar -tzf *.tar.gz` 能看到 `frontend/dist/assets/index-*.js`、`backend/dist/index.js`、`deploy/*.sh`、`docker-compose.yml`、`docs/DEPLOY_ALIYUN.md` |

## 包里包含了什么？

- `backend/dist/`              - TypeScript 编译后的 JS 产物（production）
- `backend/prisma/`            - schema.prisma + seed.ts
- `backend/package.json`、`backend/package-lock.json`、`backend/Dockerfile`
- `frontend/dist/`             - Vite build 产物（生产 sourcemap 已关闭）
- `frontend/package.json`、`frontend/package-lock.json`、`frontend/Dockerfile`、`frontend/nginx.conf`
- `docker-compose.yml`
- `.env.example`
- `deploy/`                    - 所有部署脚本 + PM2 ecosystem（见上一级 README）
- `docs/`                      - DEPLOY_ALIYUN.md / DEPLOY_TENCENT.md 等

## 怎么用？（3 行解决）

```bash
# 1) scp 到服务器
scp deploy/releases/rms-build-*.tar.gz ubuntu@你的服务器IP:/tmp/

# 2) 服务器解压
mkdir -p /opt/rms && cd /opt/rms
tar -xzf /tmp/rms-build-*.tar.gz

# 3) 剩下就是部署文档里的标准流程：
#    cp .env.example .env    # 改 JWT_SECRET / FRONTEND_URL / DATABASE_URL
#    bash deploy/install-docker-ubuntu.sh
#    bash deploy/deploy-docker.sh --seed
```

## 如何重新生成？（你本地以后改了代码用）

在项目根目录执行：
```bash
bash deploy/build-local-tarball.sh
```
新的 tar.gz 会输出到本目录。记得把**旧的删掉**再提交到仓库，避免越来越大。
