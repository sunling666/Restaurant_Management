import { Request, Response, NextFunction } from 'express'
import { ZodError } from 'zod'

// 生产环境隐藏堆栈，防止泄露内部代码结构
function pickMessage(error: any): string {
  if (error instanceof ZodError) return '请求参数不合法，请检查输入'
  if (typeof error?.message === 'string') return error.message
  return '服务器内部错误'
}

export function errorHandler(error: any, _req: Request, res: Response, _next: NextFunction) {
  const env = process.env.NODE_ENV || 'development'
  if (error instanceof ZodError) {
    return res.status(400).json({
      message: pickMessage(error),
      details: env === 'production' ? undefined : error.flatten(),
    })
  }
  if (String(error?.message || '').includes('不允许的跨域来源')) {
    return res.status(403).json({ message: '不允许的跨域来源' })
  }
  if (String(error?.message || '').includes('[BOOT_CHECK]')) {
    console.error(error.message)
    return res.status(500).json({ message: env === 'production' ? '服务启动失败，请联系管理员' : error.message })
  }
  if (error?.code === 'P2002') {
    return res.status(409).json({ message: '数据已存在，请勿重复创建' })
  }
  if (env !== 'production') console.error(error)
  res.status(error?.statusCode || error?.status || 500).json({
    message: pickMessage(error),
    stack: env === 'production' ? undefined : error?.stack,
  })
}
