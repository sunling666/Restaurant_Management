import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

export interface AuthUser { id: string; username: string; name: string; role: string }
export interface AuthRequest extends Request { user?: AuthUser }

// 启动期一次性校验密钥，避免运行时才发现 JWT 挂了
let cachedSecret: string | undefined
let cachedChecked = false
export function getJwtSecretOrThrow(): string {
  if (cachedChecked) return cachedSecret as string
  const sec = (process.env.JWT_SECRET || '').trim()
  if (sec.length < 24) {
    throw new Error('[AUTH] JWT_SECRET 强度不足：至少 24 个字符，请在 .env 中配置真正的强随机密钥')
  }
  if (/change-this|your-super-secret|changeme|default-secret/i.test(sec) && process.env.NODE_ENV === 'production') {
    throw new Error('[AUTH] 生产环境 JWT_SECRET 禁止使用示例值，请更换为高强度随机密钥')
  }
  cachedSecret = sec
  cachedChecked = true
  return sec
}

const ALLOWED_ALGORITHMS: jwt.Algorithm[] = ['HS256']
const ISSUER = process.env.JWT_ISSUER || 'rms-backend'
const AUDIENCE = process.env.JWT_AUDIENCE || 'rms-frontend'

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization || ''
    const [scheme, token] = header.split(' ')
    if (scheme !== 'Bearer' || !token) return res.status(401).json({ message: '缺少访问凭证' })

    const decoded = jwt.verify(token, getJwtSecretOrThrow(), {
      algorithms: ALLOWED_ALGORITHMS,
      issuer: ISSUER,
      audience: AUDIENCE,
    }) as jwt.JwtPayload & AuthUser

    if (!decoded.id || !decoded.username) return res.status(401).json({ message: '访问凭证不完整' })
    if (!decoded.exp || decoded.exp * 1000 < Date.now()) return res.status(401).json({ message: '访问凭证已过期' })

    req.user = { id: decoded.id, username: decoded.username, name: decoded.name, role: decoded.role }
    next()
  } catch {
    return res.status(401).json({ message: '访问凭证无效或已过期，请重新登录' })
  }
}
