/**
 * PM2 启动配置（仅用于"裸机部署"方案，Docker 方案不需要这份文件）
 *
 * 用法：
 *   1) 把本文件拷贝到云服务器，例如放到 /opt/rms/backend/ecosystem.config.cjs
 *   2) 确保 backend 已经构建：dist/ 目录存在，并且依赖、prisma generate、db push 都已执行
 *   3) 在 /opt/rms/backend 目录执行：
 *        pm2 start ecosystem.config.cjs
 *        pm2 save
 */

const path = require('path');

// 环境变量文件位置：推荐放在项目根，和 .env.example 一起维护
const ENV_FILE = path.resolve(__dirname, '..', '.env');

module.exports = {
  apps: [
    {
      name: 'rms-backend',
      script: './dist/index.js',
      cwd: __dirname,
      env_file: ENV_FILE,

      // 单实例即可（SQLite 同时多写会被 busy 锁），需要高并发请换 Postgres
      instances: 1,
      exec_mode: 'fork',

      // 内存保护 + 自动重启
      max_memory_restart: '800M',
      autorestart: true,
      watch: false,
      min_uptime: '10s',
      max_restarts: 10,
      restart_delay: 3000,

      // 日志
      error_file: path.resolve(__dirname, '..', 'logs', 'backend-error.log'),
      out_file: path.resolve(__dirname, '..', 'logs', 'backend-out.log'),
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      merge_logs: true,

      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
