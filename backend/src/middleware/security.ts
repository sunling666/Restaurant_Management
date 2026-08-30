import helmet from 'helmet'
import cors from 'cors'
import rateLimit from 'express-rate-limit'

const FRONTEND_URL = (process.env.FRONTEND_URL || 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean)
const CORS_EXTRA = (process.env.CORS_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean)

// 允许的 Origin：生产默认严格白名单；开发期允许多个常见本机端口（含 Vite / Docker）
const allowedOriginSet = new Set([...FRONTEND_URL, ...CORS_EXTRA])
if (process.env.NODE_ENV !== 'production') {
  allowedOriginSet.add('http://localhost:5173')
  allowedOriginSet.add('http://localhost:4173')
  allowedOriginSet.add('http://127.0.0.1:5173')
  allowedOriginSet.add('http://localhost:3000')
}

export function corsMiddleware() {
  return cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true)
      if (allowedOriginSet.has(origin)) return cb(null, true)
      if (process.env.NODE_ENV !== 'production') return cb(null, true)
      cb(new Error('不允许的跨域来源'))
    },
    credentials: false,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    maxAge: 86400,
  })
}

export function helmetMiddleware() {
  return helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        'default-src': ["'self'"],
        'script-src': ["'self'"],
        'style-src': ["'self'", "'unsafe-inline'"],
        'img-src': ["'self'", 'data:', 'https:'],
        'font-src': ["'self'", 'data:'],
        'connect-src': ["'self'"],
        'frame-ancestors': ["'none'"],
      },
    },
    hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
    frameguard: { action: 'DENY' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    xContentTypeOptions: true,
    noSniff: true,
    permittedCrossDomainPolicies: { policy: 'none' },
  })
}

const WINDOW_MS = Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000
export const globalLimiter = rateLimit({
  windowMs: WINDOW_MS,
  max: Number(process.env.RATE_LIMIT_MAX) || 600,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false,
  message: { message: '请求过于频繁，请稍后再试' },
  keyGenerator: (req) => (req.ip || 'unknown') + '|' + (req.headers['x-forwarded-for'] || ''),
})

export const loginLimiter = rateLimit({
  windowMs: Number(process.env.LOGIN_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: Number(process.env.LOGIN_LIMIT_MAX) || 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: '登录尝试次数过多，请稍后再试' },
  keyGenerator: (req) => (req.ip || 'unknown') + '|login|' + (req.headers['x-forwarded-for'] || ''),
})
