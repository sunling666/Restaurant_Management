import express from 'express'
import dotenv from 'dotenv'
import authRoutes from './routes/auth'
import roomRoutes from './routes/rooms'
import bookingRoutes from './routes/bookings'
import customerRoutes from './routes/customers'
import statsRoutes from './routes/stats'
import { errorHandler } from './middleware/errorHandler'
import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { helmetMiddleware, corsMiddleware, globalLimiter, loginLimiter } from './middleware/security'
import { getJwtSecretOrThrow } from './middleware/auth'
import { z } from 'zod'
import { escapeHtml, escapeAttr } from './utils/escape'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

// ---------- 部署反代：让 rateLimit / req.ip 拿到真实客户端 IP ----------
const TRUST_PROXY = (process.env.TRUST_PROXY || '1').trim()
if (TRUST_PROXY !== '0' && TRUST_PROXY.toLowerCase() !== 'false') {
  app.set('trust proxy', Number.isFinite(Number(TRUST_PROXY)) ? Number(TRUST_PROXY) : (TRUST_PROXY as any))
}

app.disable('x-powered-by')
app.use(helmetMiddleware())
app.use(express.json({ limit: '128kb' }))
app.use(express.urlencoded({ extended: false, limit: '64kb' }))
app.use(globalLimiter)
app.use(corsMiddleware())

// ---------- 启动期安全自检 ----------
function bootSanityCheck() {
  const env = process.env.NODE_ENV || 'development'
  const issues: string[] = []
  try {
    getJwtSecretOrThrow()
  } catch (e: any) {
    issues.push(String(e?.message || e))
  }
  if (!process.env.DATABASE_URL) issues.push('缺少 DATABASE_URL 环境变量')
  if (env === 'production') {
    const FRONTEND_URL = (process.env.FRONTEND_URL || '').trim()
    if (!FRONTEND_URL) issues.push('生产环境必须配置 FRONTEND_URL（用于 CORS 与邀请函链接）')
    if (/change-this|your-super-secret|localhost/i.test(process.env.JWT_SECRET || '')) {
      issues.push('生产环境 JWT_SECRET 请替换为真正的强随机密钥')
    }
  }
  if (issues.length > 0) {
    throw new Error('[BOOT_CHECK] 启动自检失败：\n - ' + issues.join('\n - '))
  }
  console.info(`[BOOT] 启动自检通过，运行环境: ${env}`)
}
bootSanityCheck()

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})
app.use('/api/auth/login', loginLimiter)
app.use('/api/auth', authRoutes)
app.use('/api/rooms', roomRoutes)
app.use('/api/bookings', bookingRoutes)
app.use('/api/customers', customerRoutes)
app.use('/api/stats', statsRoutes)

const invitationRouter = Router()
const prisma = new PrismaClient()

invitationRouter.get('/:id', async (req, res, next) => {
  try {
    const { id } = z.object({ id: z.string().uuid() }).parse(req.params)

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { room: true, customer: true },
    })

    if (!booking) {
      return res.status(404).json({ message: '预订不存在' })
    }

    const origin = process.env.FRONTEND_URL || `${req.protocol}://${req.get('host')}`
    const brand = escapeHtml('韩姐海鲜大排档')
    const customerName = escapeHtml(booking.customer.name)
    const roomName = escapeHtml(booking.room.name)
    const bookingDate = escapeHtml(booking.date)
    const startTime = escapeHtml(booking.startTime)
    const endTime = escapeHtml(booking.endTime)
    const guestCount = escapeHtml(booking.guestCount)
    const invitationUrlAttr = escapeAttr(`${origin}/invitation/${booking.id}`)

    const html = `
      <!DOCTYPE html>
      <html lang="zh-CN">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>邀请函 - ${roomName}</title>
        <meta name="referrer" content="strict-origin-when-cross-origin">
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            min-height: 100vh;
            display: flex; align-items: center; justify-content: center;
            background: #0f172a; padding: 16px;
          }
          .invitation-card {
            width: 100%; max-width: 375px; min-height: 680px; border-radius: 24px;
            overflow: hidden; position: relative;
            background-image: url('https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1920&q=80');
            background-size: cover; background-position: center;
            color: #fff; box-shadow: 0 25px 60px rgba(0,0,0,0.35);
          }
          .overlay {
            position: absolute; inset: 0;
            background: linear-gradient(to bottom, rgba(15,23,42,0.25), rgba(15,23,42,0.75));
          }
          .content {
            position: relative; z-index: 1;
            padding: 28px 24px 32px;
            display: flex; flex-direction: column;
            height: 100%; min-height: 680px;
          }
          .top-bar { display: flex; justify-content: space-between; align-items: center; }
          .brand { font-size: 13px; letter-spacing: 0.2em; text-transform: uppercase; opacity: 0.9; }
          .title-area { margin-top: 90px; text-align: center; }
          .title-area h1 { font-size: 36px; font-weight: 700; letter-spacing: 0.05em; }
          .title-area p { margin-top: 10px; font-size: 14px; opacity: 0.85; }
          .info-card {
            margin-top: 28px; background: rgba(255,255,255,0.12);
            backdrop-filter: blur(12px);
            border: 1px solid rgba(255,255,255,0.25);
            border-radius: 18px; padding: 18px;
          }
          .info-row {
            display: flex; justify-content: space-between; padding: 10px 0;
            border-bottom: 1px solid rgba(255,255,255,0.15); font-size: 14px;
          }
          .info-row:last-child { border-bottom: none; }
          .info-label { opacity: 0.8; }
          .info-value { font-weight: 600; }
          .footer { margin-top: auto; text-align: center; padding-top: 18px; font-size: 12px; opacity: 0.75; }
        </style>
      </head>
      <body>
        <div class="invitation-card">
          <div class="overlay"></div>
          <div class="content">
            <div class="top-bar"><div class="brand">${brand}</div></div>
            <div class="title-area">
              <h1>诚邀共品</h1>
              <p>尊敬的 <strong>${customerName}</strong> 先生，欢迎光临</p>
            </div>
            <div class="info-card">
              <div class="info-row"><span class="info-label">餐厅</span><span class="info-value">${brand}</span></div>
              <div class="info-row"><span class="info-label">包间</span><span class="info-value">${roomName}</span></div>
              <div class="info-row"><span class="info-label">日期</span><span class="info-value">${bookingDate}</span></div>
              <div class="info-row"><span class="info-label">时间</span><span class="info-value">${startTime} - ${endTime}</span></div>
              <div class="info-row"><span class="info-label">用餐人数</span><span class="info-value">${guestCount} 人</span></div>
            </div>
            <div class="footer">
              <p>寻味而至，不负相遇</p>
              <p>© ${brand}</p>
              <p style="margin-top:6px;word-break:break-all;">链接: <a rel="noopener noreferrer" href="${invitationUrlAttr}" style="color:inherit;">${invitationUrlAttr}</a></p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `

    res.set('Content-Type', 'text/html; charset=utf-8')
    res.set('Cache-Control', 'private, max-age=60')
    res.send(html)
  } catch (error) {
    next(error)
  }
})

app.use('/invitation', invitationRouter)
app.use((req, res) => { res.status(404).json({ message: '接口不存在' }) })
app.use(errorHandler)

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => { console.log(`服务器运行在端口 ${PORT}`) })
}

export default app
