# 餐厅包间预定管理系统

一个完整的餐厅包间预定管理平台，支持包间管理、预定管理、客户管理和邀请函发送。

## 功能特性

- **包间管理**：添加、编辑、删除包间，设置容量和可用状态
- **预定管理**：创建、查看、取消预定，跟踪预定状态
- **客户管理**：管理客户信息，包括姓名、邮箱、电话
- **日历视图**：可视化查看每日预定情况
- **邀请函发送**：自动生成 HTML 邀请函并发送邮件给客户
- **响应式设计**：完美支持 Web 端和手机端访问

## 技术栈

### 前端
- React 18 + TypeScript
- Vite 4（构建工具）
- Tailwind CSS（样式框架）
- React Router（路由管理）
- Axios（HTTP 客户端）
- React Hot Toast（消息提示）
- React Calendar（日历组件）

### 后端
- Node.js + Express + TypeScript
- Prisma ORM（数据库操作）
- SQLite（数据库）
- JWT（身份认证）
- bcrypt（密码加密）
- Nodemailer（邮件发送）
- Zod（数据验证）

## 快速开始

### 方式一：使用启动脚本（推荐）

双击运行 `start.bat` 文件，系统将自动启动前后端服务并打开浏览器。

### 方式二：手动启动

1. **安装依赖**
   ```bash
   # 安装后端依赖
   cd backend
   npm install

   # 安装前端依赖
   cd ../frontend
   npm install
   ```

2. **初始化数据库**
   ```bash
   cd backend
   npx prisma db push
   npx tsx prisma/seed.ts
   ```

3. **启动后端服务**
   ```bash
   cd backend
   npx tsx src/index.ts
   ```
   后端将运行在 http://localhost:3001

4. **启动前端服务**（新开终端窗口）
   ```bash
   cd frontend
   npm run dev
   ```
   前端将运行在 http://localhost:5173

5. **访问系统**
   打开浏览器访问 http://localhost:5173

## 默认登录信息

- **用户名**：admin
- **密码**：admin123

**重要提示**：首次登录后请立即修改密码！

## 项目结构

```
restaurant-booking-system/
├── frontend/                    # React 前端应用
│   ├── src/
│   │   ├── components/         # 可复用组件
│   │   │   ├── Layout.tsx     # 布局组件
│   │   │   ├── Sidebar.tsx    # 侧边栏导航
│   │   │   ├── Header.tsx     # 顶部导航
│   │   │   └── ProtectedRoute.tsx  # 路由保护
│   │   ├── contexts/           # React Context
│   │   │   └── AuthContext.tsx  # 认证上下文
│   │   ├── pages/              # 页面组件
│   │   │   ├── Login.tsx      # 登录页
│   │   │   ├── Dashboard.tsx  # 仪表盘
│   │   │   ├── Rooms.tsx      # 包间管理
│   │   │   ├── Bookings.tsx   # 预定管理
│   │   │   ├── Customers.tsx  # 客户管理
│   │   │   └── Calendar.tsx   # 日历视图
│   │   ├── services/           # API 服务
│   │   │   └── api.ts         # Axios 配置
│   │   ├── App.tsx            # 根组件
│   │   └── main.tsx           # 入口文件
│   ├── public/                 # 静态资源
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── tsconfig.json
│
├── backend/                     # Express 后端服务
│   ├── src/
│   │   ├── routes/             # API 路由
│   │   │   ├── auth.ts        # 认证路由
│   │   │   ├── rooms.ts       # 包间路由
│   │   │   ├── bookings.ts    # 预定路由
│   │   │   ├── customers.ts   # 客户路由
│   │   │   └── stats.ts       # 统计路由
│   │   ├── middleware/         # 中间件
│   │   │   ├── auth.ts        # JWT 认证
│   │   │   └── errorHandler.ts # 错误处理
│   │   └── index.ts           # 入口文件
│   ├── prisma/
│   │   ├── schema.prisma      # 数据库模型
│   │   └── seed.ts            # 种子数据
│   ├── package.json
│   ├── tsconfig.json
│   └── .env                   # 环境变量
│
├── docker-compose.yml          # Docker 部署配置
├── package.json               # 根 package.json
├── start.bat                  # Windows 启动脚本
└── README.md                  # 项目说明
```

## API 接口文档

### 认证接口
- `POST /api/auth/login` - 用户登录
- `GET /api/auth/me` - 获取当前用户信息

### 包间管理
- `GET /api/rooms` - 获取所有包间
- `POST /api/rooms` - 创建新包间
- `PUT /api/rooms/:id` - 更新包间信息
- `DELETE /api/rooms/:id` - 删除包间

### 预定管理
- `GET /api/bookings` - 获取所有预定
- `POST /api/bookings` - 创建新预定
- `PUT /api/bookings/:id` - 更新预定信息
- `DELETE /api/bookings/:id` - 取消预定
- `POST /api/bookings/:id/send-invitation` - 发送邀请函

### 客户管理
- `GET /api/customers` - 获取所有客户
- `POST /api/customers` - 添加新客户
- `PUT /api/customers/:id` - 更新客户信息
- `DELETE /api/customers/:id` - 删除客户

### 统计数据
- `GET /api/stats` - 获取统计数据

## 部署指南

### 使用 Docker 部署（推荐）

1. **安装 Docker 和 Docker Compose**
   ```bash
   # Windows: 下载 Docker Desktop
   # https://www.docker.com/products/docker-desktop/
   ```

2. **配置环境变量**
   ```bash
   cp .env.example .env
   # 编辑 .env 文件，填写真实的配置信息
   ```

3. **启动服务**
   ```bash
   docker-compose up -d
   ```

4. **访问系统**
   打开浏览器访问 http://localhost

### 手动部署到云服务器

1. **构建前端**
   ```bash
   cd frontend
   npm run build
   ```

2. **部署后端**
   ```bash
   cd backend
   npm run build
   npm start
   ```

3. **使用 PM2 进程管理**
   ```bash
   npm install -g pm2
   pm2 start dist/index.js --name "booking-backend"
   pm2 save
   pm2 startup
   ```

## 邮件配置

系统使用 Nodemailer 发送邀请函。要启用邮件功能，需要在 `backend/.env` 中配置：

```env
SMTP_HOST=smtp.example.com        # SMTP 服务器地址
SMTP_PORT=587                      # SMTP 端口
SMTP_SECURE=false                  # 是否使用 TLS
SMTP_USER=your-email@example.com   # 发件人邮箱
SMTP_PASS=your-email-password      # 邮箱密码
SMTP_FROM_NAME=餐厅预定系统        # 发件人名称
SMTP_FROM_ADDRESS=noreply@restaurant.com  # 发件人地址
```

**常用 SMTP 服务商配置：**
- QQ 邮箱：smtp.qq.com，端口 587
- 163 邮箱：smtp.163.com，端口 465（TLS）
- Gmail：smtp.gmail.com，端口 587

## 安全建议

1. **修改默认密码**：首次登录后立即修改 admin 账户密码
2. **使用强 JWT 密钥**：生产环境使用复杂的 JWT_SECRET
3. **启用 HTTPS**：生产环境配置 SSL 证书
4. **定期备份数据库**：定期备份 `backend/dev.db` 文件
5. **配置防火墙**：限制不必要的端口访问
6. **更新依赖**：定期运行 `npm audit fix` 更新依赖

## 常见问题

### 1. 端口被占用
如果 3001 或 5173 端口被占用，可以修改：
- 后端端口：编辑 `backend/.env` 中的 `PORT`
- 前端端口：编辑 `frontend/vite.config.ts` 中的 `server.port`

### 2. 数据库连接失败
确保 `backend/.env` 中的 `DATABASE_URL` 配置正确

### 3. 邮件发送失败
检查 SMTP 配置是否正确，确保邮箱已开启 SMTP 服务

### 4. 前端无法访问后端 API
确保后端服务已启动，且 CORS 配置正确

## 开发建议

1. **使用 Prisma Studio 查看数据库**
   ```bash
   cd backend
   npx prisma studio
   ```
   访问 http://localhost:5555 查看和管理数据库

2. **查看日志**
   ```bash
   # 后端日志
   cd backend
   npx tsx src/index.ts

   # 前端日志
   cd frontend
   npm run dev
   ```

## 后续扩展功能

- 用户权限管理（服务员、管理员等角色）
- 预定提醒（邮件、短信通知）
- 数据导出（Excel、PDF）
- 预定统计分析
- 多餐厅支持
- 移动端 APP（React Native）
- 微信小程序集成

## 技术支持

如有问题，请检查：
1. Node.js 版本 >= 16
2. 所有依赖已正确安装
3. 数据库已初始化
4. 环境变量配置正确

## 版本历史

- **v1.0.0** (2024)
  - 初始版本发布
  - 实现基础的包间、预定、客户管理功能
  - 支持邀请函发送
  - 响应式设计

## 许可证

MIT License