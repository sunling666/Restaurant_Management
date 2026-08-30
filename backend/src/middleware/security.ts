import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import cors from 'cors'

// --- Helmet：一键加安全响应头（默认严格，再按需放宽）---
// 注意：/api/auth/login 接口会被前端 SPA 调用；
// 另外 /invitation/:id 是邀请函 HTML 页面（它自身样式写 inline，允许 style/unsafe-inline）
const helmetDirectives: Parameters<typeof helmet>[0] = {
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      'default-src': ["'self'"],
      'script-src': ["'self'"],
      // 邀请函页面有内联 <style>；img 加载图片
      'style-src': ["'self'", "'unsafe-inline'"],
      'img-src': [
        "'self'",
        'data:',
        'https:',
      ],
      'connect-src': ["'self'"],
      'font-src': ["'self'", 'data:'],
      'frame-ancestors': ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false, // 若之后有嵌入图片/外链资源更容易放开
  hsts: {
    maxAge: 31536000,   // 1 年
    includeSubDomains: true,
    preload: true,
  },
  frameguard: { action: 'deny' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}

// 允许的前端源：FRONTEND_URL 环境变量（可以多个，用逗号分隔）；开发期默认 localhost:5173
function getAllowedOrigins(): (string | RegExp)[] {
  const raw = (process.env.FRONTEND_URL || 'http://localhost:5173').trim()
  if (!raw) return [/localhost:\d+$/]
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      // 允许写简单的通配：http://*.yourdomain.com
      if (s.includes('*')) {
        const pattern = s
          .replace(/[.+^${}()|[\]\\]/g, '\\$&')
          .replace(/\*/g, '.*')
        return new RegExp(`^${pattern}$`, 'i')
      }
      return s
    })
}

export function helmetMiddleware() {
  return helmet(helmetDirectives)
}

export function corsMiddleware() {
  return cors({
    origin: (origin, callback) => {
      // 允许同机/服务端内部调用不校验 origin
      if (!origin) return callback(null, true)
      const allowed = getAllowedOrigins()
      const ok = allowed.some((rule) => (typeof rule === 'string' ? rule === origin : rule.test(origin)))
      if (ok) return callback(null, true)
      callback(new Error(`CORS 不允许的源: ${origin}`))
    },
    credentials: true,
    // 限制允许的方法和请求头
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'X-Requested-With'],
    maxAge: 86400, // 预检缓存 1 天
  })
}

// --- 全局速率限制：所有 IP 访问整站 15 分钟内 500 次（兜底，避免被刷）---
export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: '请求过于频繁，请稍后再试' },
})

// --- 登录接口更严格：单 IP 15 分钟 15 次，防暴力破解 ---
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: '登录尝试次数过多，请 15 分钟后再试' },
  skipSuccessfulRequests: false, // 失败也要扣，锁住暴力破解
})
