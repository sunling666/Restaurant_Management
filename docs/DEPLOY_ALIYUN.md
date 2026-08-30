# 餐厅预订系统 - 阿里云部署教程

> 适用环境：**阿里云 ECS（云服务器 ECS）**，操作系统 **Ubuntu 22.04 LTS x86_64**。
> 轻量应用服务器 Lighthouse 操作流程和 ECS 一致（只是安全组入口不一样，第 1 节会标注）。

本教程给你两条独立路径，二选一即可：

- **方案 A（推荐）：Docker Compose 一键部署** —— 上手最快、环境完全一致、以后更新最省心。
- **方案 B：裸机部署（Node 20 + PM2 + Nginx + SQLite）** —— 不想装 Docker 用这个，后续靠 PM2 守护。

---

## 0. 部署前你得先准备好 5 件事

| 准备项 | 怎么做 |
|---|---|
| ① 买一台 ECS | 推荐 **2 核 4G**（最低 2 核 2G 能跑，但构建前端时可能要加 swap）；**镜像选 Ubuntu 22.04 64 位**；**购买时勾选"分配公网 IP"**。 |
| ② 绑定 SSH 密钥 / 设 root 密码 | 控制台 → ECS 实例 → 更多 → 密码/密钥 → 重置实例密码，或者绑定密钥对（更安全）。 |
| ③ **安全组** 放行 80 / 443 / 22 | 阿里云控制台 → ECS → 实例详情 → "安全组"标签 → 配置规则 → 入方向，按下面表格配。**不要放 3001、5173 到公网** |
| ④ 买一个域名（强烈建议） | 阿里云域名控制台注册，比如 `rms.yourdomain.com`，后面解析到 ECS 公网 IP。 |
| ⑤ 本地 Windows 能 SSH 上去 | Windows 打开 PowerShell：`ssh root@你的公网IP`，能连上就 OK。如果用密钥对：`ssh -i "C:\path\to\xxx.pem" root@公网IP`。 |

### 阿里云 ECS 安全组配置（入方向）

| 授权策略 | 优先级 | 协议类型 | 端口范围 | 授权对象 | 说明 |
|---|---|---|---|---|---|
| 允许 | 1 | 自定义 TCP | **22/22** | 0.0.0.0/0 | SSH（建议把授权对象改为你本地 IP 段，更安全） |
| 允许 | 1 | 自定义 TCP | **80/80** | 0.0.0.0/0 | HTTP |
| 允许 | 1 | 自定义 TCP | **443/443** | 0.0.0.0/0 | HTTPS |
| （不要加） | - | TCP | 3001/3001 | - | 后端只允许本机 / 反代访问，不直接对外 |

> 阿里云轻量应用服务器（Lighthouse）：控制台左侧菜单叫"防火墙"，同样放行 80 / 443 / 22。

### 域名解析

控制台 → 云解析 DNS → 你的域名 → 添加解析：

| 记录类型 | 主机记录 | 记录值 | TTL |
|---|---|---|---|
| A | `rms`（或 `@` 直接用根域名） | ECS 公网 IP | 10 分钟 |

---

## 1. 用 SSH 连上服务器，先做基础配置

```bash
# 下面所有命令都在服务器里执行（复制到 ssh 终端回车即可）

# 1-1) 系统更新一次（可选但建议）
export DEBIAN_FRONTEND=noninteractive
apt update && apt upgrade -y

# 1-2) 服务器时区改成 Asia/Shanghai（看预订时间用）
timedatectl set-timezone Asia/Shanghai
date

# 1-3) 安装一些常用工具（后续排查方便）
apt install -y curl wget vim nano htop sqlite3 git
```

---

## 2. 把代码传到服务器（二选一）

> 建议用方法 A（Git 拉取），后续改代码更新一行 `git pull` 搞定。
> 如果你用了私有仓库不想在服务器上存凭据，用方法 B（上传压缩包）。

### 方式 A：直接 git clone GitHub（推荐）

```bash
cd /opt
git clone https://github.com/sunling666/Restaurant_Management.git rms
cd rms
```

如果是私有仓库：到 GitHub → Settings → Developer settings → **Personal access tokens → Fine-grained tokens** 发一个只读 token，然后：
```
git clone https://<你的token>@github.com/sunling666/Restaurant_Management.git rms
```

### 方式 B：Windows 本地打包后 scp 上传

Windows PowerShell（先 `cd` 到你本地 Restaurant_Management 父目录）：

```powershell
# 打包（排除 node_modules、dist、日志、DB 文件，节约带宽）
tar --exclude="Restaurant_Management/node_modules" `
    --exclude="Restaurant_Management/*/node_modules" `
    --exclude="Restaurant_Management/*/dist" `
    --exclude="Restaurant_Management/*.db" `
    --exclude="Restaurant_Management/.env" `
    -czf rms-src.tar.gz Restaurant_Management

# 上传到服务器 /tmp 目录
scp -i "C:\Users\你的用户名\.ssh\aliyun.pem" rms-src.tar.gz root@ECS公网IP:/tmp/
```

然后服务器上：
```bash
cd /opt
rm -rf /opt/rms
tar -xzf /tmp/rms-src.tar.gz
mv Restaurant_Management rms
cd rms
ls
```

---

## 3. 方案 A —— Docker Compose 一键部署（推荐）

### 3-1. 服务器装 Docker + docker compose plugin

**脚本已内置**，可以直接执行（服务器里运行）：
```bash
cd /opt/rms
bash deploy/install-docker-ubuntu.sh
```

或者手动复制下面整块跑也一样：
```bash
apt-get update -qq
apt-get install -y ca-certificates curl gnupg lsb-release
mkdir -p /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null
apt-get update -qq
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# 当前用户免 sudo（需要退出再登录一次）
usermod -aG docker root
systemctl enable --now docker
docker --version && docker compose version
```

退出 SSH 再重新登录一次，再执行 `docker ps` 不报错就算装好。

### 3-2. 写生产环境变量 `.env`（**必须改，不然启动会被自检拒绝**）

```bash
cd /opt/rms
cp .env.example .env
nano .env   # 或者 vim .env
```

**最少最少必须改下面这 4 项**（其他字段按 .env.example 注释理解，不用邮件就留空）：

| 字段 | 改成 | 原因 |
|---|---|---|
| `NODE_ENV` | `production` | 触发生产安全启动自检 |
| `FRONTEND_URL` | `https://rms.yourdomain.com` | CORS 白名单 + 邀请函分享链接。**必须和浏览器地址栏一模一样**（http/https、域名、端口三处都不能差）。多个域名逗号分隔：`https://a.com,https://b.com`。 |
| `JWT_SECRET` | **32 位以上的随机字符串** | 用 `openssl rand -hex 32` 生成。用了示例密钥会直接启动失败。 |
| `DATABASE_URL` | `file:/app/data/prod.db` | Docker volume `backend-data` 就挂在 /app/data，这样 DB 不会随容器重建被清掉。 |

推荐改的：
| 字段 | 建议 |
|---|---|
| `TRUST_PROXY` | `1`（前面有反代才对） |
| `JWT_EXPIRES_IN` | `4h`（不要超过 `1d`） |
| `JWT_ISSUER` / `JWT_AUDIENCE` | 改成你自己的标识，两侧保持一致 |
| `SMTP_*` | 用阿里云企业邮 / 阿里邮箱就填对应 SMTP；不用邮件就全部留空 |

### 3-3. 一键启动（构建镜像 + 启动容器 + prisma schema 同步）

```bash
cd /opt/rms
# 首次部署用 --seed 会顺便建 admin 默认管理员、演示包间、演示客户
bash deploy/deploy-docker.sh --seed
```

后续日常更新代码就：
```bash
cd /opt/rms
git pull
bash deploy/deploy-docker.sh
```

部署完成后验证：
```bash
cd /opt/rms
docker compose ps                         # frontend/backend 都 Up
docker compose logs --tail=200 backend    # 出现 "[BOOT] 启动自检通过" + "服务器运行在端口 3001"
curl -s http://127.0.0.1:3001/health      # 返回 {"status":"ok",...}
```

浏览器打开 `http://ECS公网IP`，如果域名解析好了也可以打开 `http://rms.yourdomain.com`。

### 3-4. 初始化管理员账号

如果你没加 `--seed`，手动跑一次：
```bash
cd /opt/rms
docker compose exec backend npx prisma db push --skip-generate
docker compose exec backend npx tsx prisma/seed.ts
```

默认管理员：
| 用户名 | 密码 |
|---|---|
| `admin` | `1221`（或你在 `.env` 里设置的 `ADMIN_INIT_PASSWORD`） |

> **🔥 生产第一件事：登录进系统赶紧把 admin 密码改了！**
> （目前系统里没有"修改密码"页面的话，直接重新 seed 一个自定义密码，见 `backend/prisma/seed.ts` 里的 `adminPassword`）。

### 3-5. 上 HTTPS（推荐宿主机 Nginx + certbot 免费签发）

当前 docker-compose.yml 默认把前端 80 直接映射到宿主机 80。为了让证书管理最简单，我建议用宿主机 Nginx 做 HTTPS 卸载，具体：

1. 把 docker-compose 改成只监听本机，不对外：
   ```bash
   cd /opt/rms
   nano docker-compose.yml
   # 找到 frontend -> ports，改成: "127.0.0.1:8080:80"
   # (注意 80 前加 127.0.0.1:)
   docker compose up -d frontend
   ```
2. 宿主机装 Nginx + certbot：
   ```bash
   apt install -y nginx python3-certbot-nginx
   cat > /etc/nginx/sites-available/rms <<'EOF'
   server {
       listen 80;
       server_name rms.yourdomain.com;
       location / { proxy_pass http://127.0.0.1:8080; }
   }
   EOF
   ln -sf /etc/nginx/sites-available/rms /etc/nginx/sites-enabled/rms
   rm -f /etc/nginx/sites-enabled/default
   nginx -t && systemctl enable --now nginx && systemctl reload nginx
   ```
3. 签发证书（全自动重写 HTTPS + 自动续期）：
   ```bash
   certbot --nginx -d rms.yourdomain.com
   # certbot 会自动加定时续期 timer，不用你写 cron
   ```
4. 同时把 **`.env` 里的 `FRONTEND_URL`** 改成 `https://rms.yourdomain.com`（s 不能少），然后重启后端：
   ```bash
   cd /opt/rms && docker compose restart backend
   ```

然后浏览器打开 `https://rms.yourdomain.com` 能看到小锁。

### 3-6. 数据备份（必做）

```bash
cd /opt/rms
bash deploy/backup-db.sh
```
- 脚本会自动识别 Docker 方案还是裸机方案，把 SQLite 拷到 `./backups/` 并 gzip 压缩。
- 默认只保留最近 30 份，你可以改脚本里 `tail -n +31` 调这个阈值。

再推荐加一个 crontab 每天 3:00 自动备份：
```bash
(crontab -l 2>/dev/null; echo "0 3 * * * cd /opt/rms && bash deploy/backup-db.sh >> /opt/rms/logs/backup-cron.log 2>&1") | crontab -
```

---

## 4. 方案 B —— 裸机部署（Node 20 + PM2 + Nginx + SQLite）

不想装 Docker 就用这个，一键脚本已经写好了，**但仍建议你按步骤先改 `.env`**。

### 4-1. 先做步骤 1（系统基础）和步骤 2（传代码）

同上文。

### 4-2. 配置 `.env`（和 Docker 版有 1 处不一样！）

```bash
cd /opt/rms
cp .env.example .env
nano .env
```

**`DATABASE_URL` 请改成宿主机路径**：
| 字段 | 值 |
|---|---|
| `NODE_ENV` | `production` |
| `FRONTEND_URL` | `https://rms.yourdomain.com` |
| `JWT_SECRET` | `openssl rand -hex 32` |
| **`DATABASE_URL`** | **`"file:/opt/rms/data/prod.db"`**（注意不是 `/app/data/...`） |
| `TRUST_PROXY` | `1` |

其他和 Docker 版一致。

### 4-3. 一键部署（包含装 Node、装 PM2、前后端构建、写 Nginx）

```bash
cd /opt/rms
# 如果域名不是示例 rms.example.com，用 DEPLOY_DOMAIN 传
export DEPLOY_DOMAIN=rms.yourdomain.com
export DEPLOY_USER=root   # 如果你的登录用户不是 root，用 ubuntu 等
bash deploy/deploy-baremetal.sh
```

跑完如果没报错，继续：

### 4-4. 初始化管理员 & 上 HTTPS

```bash
# 种子管理员
cd /opt/rms/backend
npx tsx prisma/seed.ts

# HTTPS
certbot --nginx -d rms.yourdomain.com

# 改完 FRONTEND_URL 记得重启后端
cd /opt/rms/backend
pm2 restart rms-backend
```

查看状态 / 日志：
```bash
pm2 list
pm2 logs rms-backend --lines 200
systemctl status nginx
cat /var/log/nginx/error.log | tail -n 30
```

日常更新代码：
```bash
cd /opt/rms && git pull
# 后端（如有变更）
cd /opt/rms/backend && npm ci --no-audit --no-fund && npx prisma generate && npm run build && npx prisma db push && pm2 restart rms-backend
# 前端（如有变更）
cd /opt/rms/frontend && npm ci --no-audit --no-fund && npm run build && rm -rf /var/www/rms/* && cp -a dist/* /var/www/rms/ && systemctl reload nginx
```

---

## 5. 部署验收 Checklist（10 条走完再交给客户）

1. ✅ `https://rms.yourdomain.com` 打开登录页，地址栏有小锁
2. ✅ 用 `admin / 1221` 能登录，关页签重新打开仍保持登录（JWT OK）
3. ✅ 新增一个客户 → 保存成功；加一个包间 → 保存成功；新建预订（日期+时段+客户+包间）→ 保存成功
4. ✅ 预订列表点击"到客 / 用餐结束 / 取消 / 生成邀请函"都不报错
5. ✅ 总览看板 Tab 切换：按日期视图、按包间视图都正常显示
6. ✅ 用"生成邀请函"出来的分享链接，在无痕窗口打开正常（域名正确、中文不乱码、无 XSS 弹窗/跳转）
7. ✅ 地址栏直接访问不存在的路径 `/not-found` 不会白屏（SPA 回退到 index.html）
8. ✅ 访问 `https://rms.yourdomain.com/api/me` 返回 401 或 JWT 错误（反代 /api 通了）
9. ✅ `curl -I https://rms.yourdomain.com/` 响应头里能看到 `X-Content-Type-Options: nosniff` 和 `Strict-Transport-Security`（HTTPS 生效）
10. ✅ `reboot` 重启服务器，再访问域名页面正常（Docker 的 `restart: unless-stopped` 或 PM2 `pm2 startup` 生效）

---

## 6. 常见报错 & 解决（阿里云高频坑）

| 现象 | 常见原因 | 解决 |
|---|---|---|
| 浏览器域名直接打不开、连接超时 | 安全组没放 80/443 或域名解析错 | ECS 控制台 → 安全组 → 入方向检查；再用 `nslookup rms.yourdomain.com` 看是不是你公网 IP。 |
| 访问域名出现 **502 Bad Gateway** | Nginx 反代后端但 PM2/Docker 后端没启动 | `pm2 logs rms-backend --lines 200` / `docker compose logs backend --tail 200` |
| **启动就退**，backend 日志出现 `[BOOT_CHECK] 启动自检失败` | `.env` 里 JWT_SECRET 还是示例值 / FRONTEND_URL 没填 / DATABASE_URL 写错 | 按 3-2 或 4-2 重新改 `.env`。 |
| **跨域 / 403 / CORS 不允许**（登录接口红） | `.env` 的 `FRONTEND_URL` 没和浏览器地址栏**完全一致** | 比如浏览器是 `https://rms.xxx.com`，你写的 `https://rms.xxx.com/` 最后多了斜杠也不行；http / https 更不能错。多个域名逗号分隔。 |
| 改了代码刷新前端还是旧的 | 浏览器缓存 / Nginx 静态资源缓存 | 硬刷新 Ctrl+Shift+R；或者在 Nginx 里 `add_header Cache-Control "no-cache"` 临时取消缓存验证后再改回。 |
| 后端报错 `SQLITE_BUSY` | 多个 Node 进程并发写 SQLite | 本项目 PM2 配置已设 `instances: 1`，不要改成 cluster/max；需要并发的话换 Postgres 再扩容。 |
| 内存 1G / 2G 的机器构建前端**卡住或进程被杀** | Vite build 需要至少 1.2G 内存 | 1) 本地 `npm run build` 把 `frontend/dist` 上传（见 `deploy/build-local-tarball.sh`）；2) 或者 `fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile` 加 2G swap。 |
| 发不出邀请函邮件（SMTP） | 阿里云默认封禁 25 端口 | 不用 25，改用 **465（SSL，`SMTP_SECURE=true`）或 587（STARTTLS，`SMTP_SECURE=false`）**；如果是阿里企业邮填 `smtp.qiye.aliyun.com`、465。 |
| 快照/备份卷 /dev/vda1 100% 磁盘满 | 没清理 Docker 镜像、日志 | `docker system prune -af`；`pm2 flush`；`bash deploy/backup-db.sh` 配合 `ncdu /` 看哪占了空间。 |

---

## 7. 从 0 到对外可用的"最短命令链"（按顺序执行，推荐收藏）

```
# 一、服务器初始化（SSH 连上后，root 用户）
export DEBIAN_FRONTEND=noninteractive
apt update && apt upgrade -y
timedatectl set-timezone Asia/Shanghai
apt install -y curl wget vim nano htop sqlite3 git

# 二、装 Docker（方案 A）
cd /opt && git clone https://github.com/sunling666/Restaurant_Management.git rms && cd rms
bash deploy/install-docker-ubuntu.sh
# <退出 SSH 再登录一次，让 docker 组生效>

# 三、改生产环境变量
cd /opt/rms
cp .env.example .env
# 手动改 .env 里 NODE_ENV / FRONTEND_URL / JWT_SECRET / DATABASE_URL（见 3-2）

# 四、一键部署 + 种子数据
bash deploy/deploy-docker.sh --seed

# 五、HTTPS（DNS 解析好后执行）
#    3-5 那 3 步：1) docker-compose 前端只监听 127.0.0.1:8080
#                2) 写宿主机 nginx 反代
#                3) certbot --nginx -d rms.yourdomain.com

# 六、备份自动化
(crontab -l 2>/dev/null; echo "0 3 * * * cd /opt/rms && bash deploy/backup-db.sh >> /opt/rms/logs/backup-cron.log 2>&1") | crontab -
```

走完以上 6 步 = HTTPS 可用 + 进程守护 + 每日自动备份 + 数据持久化。
