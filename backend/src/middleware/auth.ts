import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

export interface AuthRequest extends Request {
  user?: {
    id: string
    username: string
    name: string
    role: string
  }
}

// JWT 校验选项（和 auth.ts 签发时保持一致），目的：
// 1) 强制算法白名单，防止 alg=none 或弱算法伪造
// 2) 校验 issuer/audience，防止跨系统 token 复用
function getVerifyOptions() {
  return {
    algorithms: ['HS256'] as jwt.VerifyOptions['algorithms'],
    issuer: process.env.JWT_ISSUER || 'rms-backend',
    audience: process.env.JWT_AUDIENCE || 'rms-frontend',
  }
}

export function getJwtSecretOrThrow(): string {
  const s = process.env.JWT_SECRET
  if (!s || s.length < 32) {
    // 直接抛错，防止部署漏配导致整个系统用“空密钥”跑
    throw new Error('缺少 JWT_SECRET 环境变量，且长度不少于 32 个字符')
  }
  return s
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ message: '未授权访问' })
  }

  const token = authHeader.split(' ')[1]
  try {
    const secret = getJwtSecretOrThrow()
    const decoded = jwt.verify(token, secret, getVerifyOptions()) as any
    req.user = decoded
    next()
  } catch {
    return res.status(401).json({ message: '无效的令牌' })
  }
}
