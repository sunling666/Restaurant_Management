# 餐厅预订系统 - 腾讯云部署教程

> 适用环境：**腾讯云轻量应用服务器 Lighthouse / 云服务器 CVM**，操作系统 **Ubuntu 22.04 LTS**；或腾讯云宝塔面板。
> 和阿里云教程的差异点主要是：控制台入口（安全组/防火墙叫法不同）、DNS 解析、CDN 服务、以及常见的"宝塔面板"选择。本教程重点讲 **腾讯云独有的部分**，Docker / 裸机 两条路径和阿里云是共用脚本，会重复最少的内容。

---

## 0. 先选你要用的服务器类型（腾讯云有 3 条路线）

| 服务器类型 | 推荐人群 | 部署方案本教程对应 |
|---|---|---|
| ① 轻量应用服务器 Lighthouse（🚀 新手首选，便宜、自带应用镜像） | 个人 / 中小餐厅、2 核 4G 起步、月预算 50-100 | 第 1-4 节 |
| ② 云服务器 CVM（弹性、网络强） | 打算后期加多机、负载均衡、VPC | 第 1-4 节（和 Lighthouse 共用） |
| ③ 宝塔 Linux 面板（可视化，鼠标点点） | 对命令行完全不熟、以前一直用宝塔 | 第 5 节 |

> 前两种方案底层都是 Ubuntu，**共用同一套脚本**（`deploy/deploy-docker.sh` / `deploy/deploy-baremetal.sh`），只是第 1 节的"控制台放行端口"不一样。

---

## 1. 腾讯云独有的准备项（跟着做）

### 1-1. 买机器 & 选镜像

1. 登录腾讯云控制台 → **轻量应用服务器 Lighthouse**（或"云服务器 CVM"）→ 新建。
2. 镜像：**Ubuntu 22.04 LTS x86_64**（不要用"应用镜像 → Docker"或者"宝塔镜像"，除非你明确要用宝塔那节。）
3. 套餐：建议 **2 核 4G / 60G SSD / 4M 带宽** 起。
4. 登录方式：
   - 推荐用 **密钥对**（新建一个 `tencent.pem` 下载到本地，Windows 放 `C:\Users\你\.ssh\tencent.pem`）。
   - 新手也可以选"设置密码"。

### 1-2. 放行端口（腾讯云和阿里云名称不一样！）

**Lighthouse 轻量应用服务器**：
- 控制台 → 轻量服务器 → 实例卡片 → 点进去 → 左侧"**防火墙**" → 添加规则：
  | 类型 | 来源 | 协议端口 | 策略 |
  |---|---|---|---|
  | 自定义 | 0.0.0.0/0 | TCP:22 | 允许（或改为你本地 IP） |
  | HTTP(80) | 0.0.0.0/0 | TCP:80 | 允许 |
  | HTTPS(443) | 0.0.0.0/0 | TCP:443 | 允许 |
  | **不要加 3001/3000/5173** | — | — | 后端不对外，避免被扫 |

**CVM 云服务器**：
- 控制台 → CVM → 实例 → "安全组" Tab → 入站规则：
  | 类型 | 来源 | 协议端口 | 策略 |
  |---|---|---|---|
  | SSH | 0.0.0.0/0 或 本地IP | 22 | 允许 |
  | HTTP | 0.0.0.0/0 | 80 | 允许 |
  | HTTPS | 0.0.0.0/0 | 443 | 允许 |

### 1-3. 域名解析（腾讯云 DNSPod）

如果你的域名在腾讯云/DNSPod 买的，按下面填：
控制台 → **DNSPod 域名解析** → 点你的域名 → 添加记录：

| 主机记录 | 记录类型 | 线路类型 | 记录值 | TTL |
|---|---|---|---|---|
| `rms`（或 `@` 用根域名） | A | 默认 | **轻量/CVM 的公网 IP** | 600 |

等 1 分钟，Windows PowerShell 测试 `nslookup rms.yourdomain.com` 能解析到公网 IP 就 OK。

### 1-4. 本地 SSH 连接

```powershell
# Windows PowerShell
ssh -i "C:\Users\你\.ssh\tencent.pem" ubuntu@你的公网IP
# 第一次登录如果是密码：
ssh ubuntu@你的公网IP
```

如果是 Lighthouse 用的 Ubuntu 镜像，默认用户可能是 `lighthouse` / `ubuntu` 都能试一下。登上以后 `sudo -i` 切 root 跑下面所有命令。

---

## 2. 方案 A：Docker Compose（推荐） —— 和阿里云几乎一样

```bash
# 切换到 root
sudo -i
export DEBIAN_FRONTEND=noninteractive
apt update && apt upgrade -y && apt install -y curl wget vim nano htop git sqlite3
timedatectl set-timezone Asia/Shanghai

# 拉代码
cd /opt
git clone https://github.com/sunling666/Restaurant_Management.git rms
cd rms
```

### 2-1. 装 Docker

已提供脚本：
```bash
cd /opt/rms
bash deploy/install-docker-ubuntu.sh
# 退出 SSH 再登录一次
```

### 2-2. 改 `.env`（**关键！和阿里云 3-2 表格完全一致**）

```bash
cd /opt/rms
cp .env.example .env
nano .env
```

最少修改：
| 字段 | 值 |
|---|---|
| NODE_ENV | production |
| FRONTEND_URL | `https://rms.yourdomain.com`（必须和浏览器地址栏一模一样！） |
| JWT_SECRET | `openssl rand -hex 32` 生成的 32 位字符串 |
| DATABASE_URL | `file:/app/data/prod.db` |

### 2-3. 一键起 + 种子数据

```bash
cd /opt/rms
bash deploy/deploy-docker.sh --seed
```

完成后：
```bash
docker compose ps
curl -s http://127.0.0.1:3001/health
```

### 2-4. 腾讯云签发免费证书（两种方式）

腾讯云的好处是**可以在控制台直接申请免费 TrustAsia 单域名证书并下载 nginx 格式**，不一定非要走 Let's Encrypt / certbot。

**方法 1：certbot 自动（和阿里云一样）**
```bash
# 把 docker-compose frontend 端口改成只监听 127.0.0.1:8080
apt install -y nginx python3-certbot-nginx
# 写 /etc/nginx/sites-available/rms 反代到 127.0.0.1:8080，然后
certbot --nginx -d rms.yourdomain.com
```

**方法 2：腾讯云控制台免费证书（推荐，1 年有效）**
1. 腾讯云控制台 → **SSL 证书** → 申请免费证书（TrustAsia DV，单域名），填 `rms.yourdomain.com`。
2. 验证方式选"自动 DNS 验证"（域名在 DNSPod 下直接一键过）。
3. 签发后 → 下载 Nginx 格式证书，得到 `.crt` 和 `.key` 两个文件。
4. 上传到服务器：
   ```powershell
   # Windows PowerShell 本机
   scp -i C:\Users\你\.ssh\tencent.pem "D:\下载\rms_yourdomain_com_nginx\rms.yourdomain.com.key" ubuntu@IP:/tmp/
   scp -i C:\Users\你\.ssh\tencent.pem "D:\下载\rms_yourdomain_com_nginx\rms.yourdomain.com_bundle.crt" ubuntu@IP:/tmp/
   ```
5. 服务器里：
   ```bash
   mkdir -p /etc/nginx/ssl
   mv /tmp/rms.yourdomain.com.key /etc/nginx/ssl/rms.key
   mv /tmp/rms.yourdomain.com_bundle.crt /etc/nginx/ssl/rms.crt
   chmod 600 /etc/nginx/ssl/rms.*
   ```
6. 写 HTTPS 的 Nginx：
   ```bash
   cat > /etc/nginx/sites-available/rms <<'EOF'
   server {
       listen 80;
       server_name rms.yourdomain.com;
       return 301 https://$host$request_uri;
   }
   server {
       listen 443 ssl http2;
       server_name rms.yourdomain.com;

       ssl_certificate     /etc/nginx/ssl/rms.crt;
       ssl_certificate_key /etc/nginx/ssl/rms.key;
       ssl_protocols       TLSv1.2 TLSv1.3;
       ssl_ciphers         HIGH:!aNULL:!MD5;
       ssl_prefer_server_ciphers on;

       add_header X-Content-Type-Options "nosniff" always;
       add_header X-Frame-Options "DENY" always;
       add_header Referrer-Policy "strict-origin-when-cross-origin" always;
       add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

       location / { proxy_pass http://127.0.0.1:8080; }
   }
   EOF
   ln -sf /etc/nginx/sites-available/rms /etc/nginx/sites-enabled/rms
   rm -f /etc/nginx/sites-enabled/default
   nginx -t && systemctl enable --now nginx && systemctl reload nginx
   ```
7. **别忘了同时改 `.env` 里 `FRONTEND_URL=https://rms.yourdomain.com`，然后**：
   ```bash
   cd /opt/rms && docker compose restart backend
   ```

### 2-5. 腾讯云额外推荐：静态资源放 COS + CDN（大流量、访问慢场景）

如果客户用手机多，而服务器带宽只有 2-3M，就把前端 `dist/assets/*.js/*.css/*.png` 扔到 **COS 对象存储** 再挂 **CDN 加速**，主页面还是在服务器：

1. 控制台 → **对象存储 COS** → 新建桶（选公有读私有写），例如 `rms-static-1300000000`。
2. 上传 `frontend/dist/assets/` 到桶的 `/assets/` 路径（或者整个 dist 都行）。
3. 桶的"**域名管理**" 绑定自定义静态域名 `static.yourdomain.com`，打开默认 CDN 加速。
4. 生产前端构建时注入 CDN 前缀，把下面这段加到 `frontend/vite.config.ts`：
   ```ts
   // 只在生产走 CDN
   base: process.env.VITE_CDN_BASE || '/',
   ```
   构建前加环境变量：
   ```bash
   VITE_CDN_BASE=https://static.yourdomain.com/ npm run build
   ```
5. 主页面（`/index.html`）仍然留在服务器 Nginx，SPA 回退逻辑不变；`location /assets/` 里再 301/直接反代到 COS 都行。

这步是可选性能优化，不做也完全能用。

### 2-6. 备份 & 每日自动化

```bash
cd /opt/rms
bash deploy/backup-db.sh
(crontab -l 2>/dev/null; echo "0 3 * * * cd /opt/rms && bash deploy/backup-db.sh >> /opt/rms/logs/backup-cron.log 2>&1") | crontab -
```

更稳的做法：把 `backups/` 每天同步一份到腾讯云 COS（装 COSCMD 工具：`pip install coscmd`，写个脚本 `coscmd upload -rs /opt/rms/backups backups/` 塞 cron 就行）。

---

## 3. 方案 B：裸机部署（Node + PM2 + Nginx，不想装 Docker 用）

步骤和阿里云 4-1 ~ 4-4 完全一样，脚本通用：
```bash
sudo -i
cd /opt/rms
# 先改 .env（DATABASE_URL 改成  "file:/opt/rms/data/prod.db"）

export DEPLOY_DOMAIN=rms.yourdomain.com
export DEPLOY_USER=ubuntu   # 腾讯云 Ubuntu 默认用户是 ubuntu，不是 root
bash deploy/deploy-baremetal.sh
```

初始化管理员 & HTTPS：
```bash
cd /opt/rms/backend
sudo -u ubuntu npx tsx prisma/seed.ts

# HTTPS 二选一：certbot 或 腾讯云控制台免费证书（见 2-4）
certbot --nginx -d rms.yourdomain.com
```

---

## 4. 腾讯云轻量服务器独有的坑 & 解决

| 现象 | 腾讯云原因 | 解决 |
|---|---|---|
| 邮件 SMTP 连不上（587/465 也超时） | 腾讯云新账号默认**限制 25 端口外连**，部分区域 587 也会被风控。 | 发邮件用**腾讯云企业邮**的 465（SSL），或改用 API 发送（腾讯云 SES / SendCloud / 阿里企业邮）。SMTP 填 `smtp.exmail.qq.com`、465、`SMTP_SECURE=true`。 |
| SSH 登不上，控制台 VNC 也进不去 | 可能买了带"宝塔"的镜像，宝塔默认强制先面板登录 SSH。 | 要么按宝塔提示走面板绑定，要么重装成纯净 Ubuntu 22.04。 |
| 公网 IP Ping 不通 / 浏览器加载慢但本地 curl 正常 | 轻量服务器"流量包用完后限速 128Kbit/s"，或者 DDOS 防护误封。 | 控制台 → 轻量 → 监控 → 流量包用了多少；→ 安全 → DDoS 防护里看有没有黑洞。 |
| 用 Docker 后 `docker compose up` 卡在 pull 镜像 | 腾讯云默认出国带宽低 | 在 `/etc/docker/daemon.json` 加"腾讯云 Docker 镜像加速"：https://mirror.ccs.tencentyun.com （文档路径：控制台 → 容器服务 TKE → 镜像加速器），然后 `systemctl restart docker`。 |
| `certbot` 签发失败，提示 DNS 解析不到 | DNSPod 解析没生效 / CAA 记录拦了 Let's Encrypt | `nslookup rms.yourdomain.com` 确认；或直接用腾讯云 SSL 控制台免费证书（2-4 方法 2）绕过去。 |
| 域名解析完能开，但登录接口全 403 / CORS | 和阿里云一样，`.env` 的 `FRONTEND_URL` 必须和浏览器地址栏一字不差 | 特别注意 `https://rms.xxx.com` 不能写 `https://rms.xxx.com/`（最后多一个斜杠） |
| 低配置 1 核 2G 卡死 | Vite build / node OOM | ① 加 swap（`fallocate -l 2G /swapfile && ...`） ② **用本地预构建产物上传**（见 `deploy/build-local-tarball.sh`） |

---

## 5. 方案 C：用"宝塔面板"部署（完全鼠标操作版）

> 适合：完全不想敲命令、以前项目全靠宝塔维护的场景。
> 我仍然建议"**宝塔面板 + 上面的裸机脚本 / Docker 二选一**"，不要去宝塔应用市场点 Node 版本管理、Nginx 分开装再粘代码——会踩版本不一致的坑。

### 5-1. 腾讯云买一个"宝塔面板镜像"轻量服务器

购买镜像选 "应用镜像 → 宝塔面板"（最新版就行）。
买完以后实例详情页会给你：
- 宝塔面板地址：`http://公网IP:8888/xxxxxxx`
- 初始 username / password

**重点：轻量服务器防火墙**要放行 `8888/8888`、`80`、`443`、`22`、`3001`（临时放行，部署完再关 3001/8888）。

### 5-2. 宝塔面板首次登录按推荐装软件

弹窗的 LNMP 套件里：
- Nginx：装 1.24 / 1.26
- MySQL：**不要装**（我们项目用 SQLite，没 MySQL 需求，省内存）
- PHP：**不要装**
- 纯静态 / Node：选 Node.js 20（如果有），没的话先不装，后面用命令行装

### 5-3. 把代码上传到服务器

两种方式都能用宝塔搞定：
1. 左侧"**文件**" → 进入 `/opt/` → 新建文件夹 `rms` → 上传你本地 `rms-src.tar.gz` 到 `/opt/rms/` → 右键解压。
2. 或者左侧"**终端**"：
   ```bash
   cd /opt && rm -rf rms && git clone https://github.com/sunling666/Restaurant_Management.git rms
   ```

### 5-4. 用宝塔终端执行裸机一键脚本（**最稳**）

```bash
# 先进入终端
export DEPLOY_DOMAIN=rms.yourdomain.com
export DEPLOY_USER=www     # 宝塔默认运行用户一般是 www（Nginx 也是 www-data/www 之一，脚本会自动容错）
bash /opt/rms/deploy/deploy-baremetal.sh
```

跑完继续：
```bash
cd /opt/rms/backend
npx tsx prisma/seed.ts
```

### 5-5. 在宝塔里接管 Nginx & SSL（可选美化版）

虽然脚本已经帮你写好了 `/etc/nginx/sites-available/rms`，但如果想在宝塔面板里点"SSL / 伪静态 / 重启 Nginx"可视化：
1. 宝塔 → **网站** → 添加站点 → 域名 `rms.yourdomain.com` → 根目录随便选 `/var/www/rms` → PHP 版本选"纯静态"。
2. 点"设置" → **SSL**：
   - 选项 1：Let's Encrypt（宝塔自带一键）
   - 选项 2：粘贴你在腾讯云 SSL 控制台下载的 `.key` 和 `.crt` 内容（推荐，1 年有效）
   - 开启"强制 HTTPS"。
3. 点"设置" → **配置文件**：把里面 `server {}` 段替换成裸机教程第 7 步的 Nginx 内容（`location /api/` 反代 3001、`location /invitation/` 反代、SPA `try_files` 回退等）→ 保存。
4. 点服务 → Nginx → 重载配置。

### 5-6. 后端用宝塔 "PM2管理器" 插件（可选，不喜欢命令行就用这个）

1. 宝塔 → **软件商店** → 搜索 PM2 → 装 "PM2管理器"。
2. 打开 PM2 → 添加项目：
   - 项目名称：`rms-backend`
   - 启动文件：`/opt/rms/backend/dist/index.js`
   - 项目目录：`/opt/rms/backend`
   - 运行用户：root 或 www
   - 环境变量文件：手动填 `/opt/rms/.env`（有的插件不读 env_file，可以在 "环境变量" Tab 里把 .env 全部键值复制粘贴进去）
3. 启动 → 日志里看到 `服务器运行在端口 3001` 且无 `BOOT_CHECK` 报错就 OK。

### 5-7. 宝塔数据备份

两种结合：
- 宝塔面板自带"计划任务"：每天 3:00 备份 `/opt/rms/data/prod.db` 和 `/opt/rms/.env`，可以同时传腾讯云 COS（装插件即可）。
- 也继续跑 `bash /opt/rms/deploy/backup-db.sh`。

---

## 6. 验收 & 常见问题

验收清单（10 条）和阿里云文档第 5 节完全一致，建议直接对一遍。
如果遇到：
- 启动自检失败：检查 `.env` 的 JWT_SECRET / FRONTEND_URL / NODE_ENV
- 前端接口 CORS / 403：检查 FRONTEND_URL 和浏览器 Origin 完全一致
- 邮件发不出：改企业邮 465 SSL，别用 25
- 证书签不出来：改用腾讯云控制台 SSL 免费证书（2-4 方法 2）

---

## 7. 最短命令链（腾讯云轻量 + Docker 快速上线）

```
# 1. Lighthouse → 防火墙开 22/80/443；DNSPod 把 rms 子域名 A 记录解析到公网 IP
# 2. SSH 登录后：
sudo -i
export DEBIAN_FRONTEND=noninteractive
apt update && apt upgrade -y && apt install -y git curl wget nano htop sqlite3
timedatectl set-timezone Asia/Shanghai

cd /opt
git clone https://github.com/sunling666/Restaurant_Management.git rms && cd rms
bash deploy/install-docker-ubuntu.sh
# <退出 SSH 再登录一次>

cd /opt/rms
cp .env.example .env
# nano .env  -> NODE_ENV=production / FRONTEND_URL=https://rms.你的域名 / JWT_SECRET=随机32位 / DATABASE_URL=file:/app/data/prod.db

bash deploy/deploy-docker.sh --seed
# <部署成功>

# 3. 上 HTTPS：docker-compose.yml 前端只监听 127.0.0.1:8080，然后
apt install -y nginx python3-certbot-nginx
# 写 80 反代到 127.0.0.1:8080，然后 certbot --nginx -d rms.你的域名
cd /opt/rms && docker compose restart backend

# 4. 每日自动备份
(crontab -l 2>/dev/null; echo "0 3 * * * cd /opt/rms && bash deploy/backup-db.sh >> /opt/rms/logs/backup-cron.log 2>&1") | crontab -
```
