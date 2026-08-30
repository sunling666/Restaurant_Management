import { Request, Response, NextFunction } from 'express'
import { ZodError } from 'zod'

// 把错误信息里可能出现的绝对路径、项目结构等敏感信息脱敏
function desensitize(err: any): { message: string; details?: any; stack?: string } {
  const raw: string = (err && err.stack) ? String(err.stack) : ''
  let message = String((err && err.message) || '服务器内部错误')
  const redacted = '[redacted]'
  // 去掉可能暴露的本机绝对路径（Windows 盘符路径、Unix 路径）
  message = message.replace(/[A-Z]:\\[^\s"']+/gi, redacted)
  message = message.replace(/\/(home|Users|root|var|tmp|etc)\/[^\s"']+/gi, redacted)
  message = message.replace(/node_modules\\[^"',)]+/gi, redacted)
  message = message.replace(/node_modules\/[^"',)]+/gi, redacted)
  // Zod 抛出的 validation 细节里一般不含敏感信息，可透传
  const details = err instanceof ZodError ? err.flatten() : undefined
  // 堆栈：仅开发环境返回，且过一次脱敏
  const stack =
    process.env.NODE_ENV === 'development'
      ? raw
          .replace(/[A-Z]:\\[^\s]+/gi, redacted)
          .replace(/\/(home|Users|root|var|tmp|etc)\/[^\s]+/gi, redacted)
      : undefined
  return { message, details, stack }
}

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) {
  const safe = desensitize(err)

  // Zod 校验错误 → 400 + 字段级错误详情
  if (err instanceof ZodError) {
    return res.status(400).json({
      message: safe.message || '参数不合法',
      details: safe.details,
    })
  }

  // Prisma 已知错误：给安全错误提示 + 打详细日志
  if (err && (err.code === 'P2002' || typeof err.code === 'string' && err.code.startsWith('P'))) {
    console.error('[PRISMA_ERR]', { code: err.code, meta: err.meta })
    if (err.code === 'P2002') {
      const target = Array.isArray(err.meta?.target) ? err.meta.target.join(',') : '数据'
      return res.status(409).json({ message: `${target} 已存在，请更换` })
    }
    return res.status(500).json({ message: '数据处理失败，请稍后重试' })
  }

  // CORS 错误 & 业务 4xx：如果已设 status，直接用；否则 500
  const status = err && typeof err.status === 'number' ? err.status : 500

  if (status >= 500) {
    // 服务端错误：写一份日志（仅关键字段，不写密码/token）
    console.error('[SERVER_ERR]', {
      status,
      message: safe.message,
      url: req.url,
      method: req.method,
      user: (req as any).user?.id ?? null,
    })
  }

  res.status(status).json({
    message: safe.message,
    ...(safe.stack ? { stack: safe.stack } : {}),
  })
}
