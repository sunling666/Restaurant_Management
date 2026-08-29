import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import authRoutes from './routes/auth'
import roomRoutes from './routes/rooms'
import bookingRoutes from './routes/bookings'
import customerRoutes from './routes/customers'
import statsRoutes from './routes/stats'
import { errorHandler } from './middleware/errorHandler'
import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authMiddleware, AuthRequest } from './middleware/auth'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}))
app.use(express.json())

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.use('/api/auth', authRoutes)
app.use('/api/rooms', roomRoutes)
app.use('/api/bookings', bookingRoutes)
app.use('/api/customers', customerRoutes)
app.use('/api/stats', statsRoutes)

const invitationRouter = Router()
const prisma = new PrismaClient()

invitationRouter.get('/:id', async (req, res) => {
  try {
    const booking = await prisma.booking.findUnique({
      where: { id: req.params.id },
      include: {
        room: true,
        customer: true,
      },
    })

    if (!booking) {
      return res.status(404).json({ message: '预定不存在' })
    }

    const origin = process.env.FRONTEND_URL || `${req.protocol}://${req.get('host')}`
    const invitationUrl = `${origin}/invitation/${booking.id}`

    const html = `
      <!DOCTYPE html>
      <html lang="zh-CN">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>邀请函 - ${booking.room.name}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #0f172a;
            padding: 16px;
          }
          .invitation-card {
            width: 100%;
            max-width: 375px;
            min-height: 680px;
            border-radius: 24px;
            overflow: hidden;
            position: relative;
            background-image: url('https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1920&q=80');
            background-size: cover;
            background-position: center;
            color: #fff;
            box-shadow: 0 25px 60px rgba(0,0,0,0.35);
          }
          .overlay {
            position: absolute;
            inset: 0;
            background: linear-gradient(to bottom, rgba(15,23,42,0.25), rgba(15,23,42,0.75));
          }
          .content {
            position: relative;
            z-index: 1;
            padding: 28px 24px 32px;
            display: flex;
            flex-direction: column;
            height: 100%;
            min-height: 680px;
          }
          .top-bar {
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .brand {
            font-size: 13px;
            letter-spacing: 0.2em;
            text-transform: uppercase;
            opacity: 0.9;
          }
          .status-badge {
            padding: 6px 12px;
            border-radius: 999px;
            background: rgba(255,255,255,0.15);
            backdrop-filter: blur(8px);
            border: 1px solid rgba(255,255,255,0.25);
            font-size: 12px;
          }
          .title-area {
            margin-top: 90px;
            text-align: center;
          }
          .title-area h1 {
            font-size: 36px;
            font-weight: 700;
            letter-spacing: 0.05em;
          }
          .title-area p {
            margin-top: 10px;
            font-size: 14px;
            opacity: 0.85;
          }
          .info-card {
            margin-top: 28px;
            background: rgba(255,255,255,0.12);
            backdrop-filter: blur(12px);
            border: 1px solid rgba(255,255,255,0.25);
            border-radius: 18px;
            padding: 18px;
          }
          .info-row {
            display: flex;
            justify-content: space-between;
            padding: 10px 0;
            border-bottom: 1px solid rgba(255,255,255,0.15);
            font-size: 14px;
          }
          .info-row:last-child {
            border-bottom: none;
          }
          .info-label {
            opacity: 0.8;
          }
          .info-value {
            font-weight: 600;
          }
          .footer {
            margin-top: auto;
            text-align: center;
            padding-top: 18px;
            font-size: 12px;
            opacity: 0.75;
          }
        </style>
      </head>
      <body>
        <div class="invitation-card">
          <div class="overlay"></div>
          <div class="content">
            <div class="top-bar">
              <div class="brand">韩姐海鲜大排档</div>
            </div>
            <div class="title-area">
              <h1>诚邀共品</h1>
              <p>尊敬的 <strong>${booking.customer.name}</strong> 先生，欢迎光临</p>
            </div>
            <div class="info-card">
              <div class="info-row">
                <span class="info-label">餐厅</span>
                <span class="info-value">韩姐海鲜大排档</span>
              </div>
              <div class="info-row">
                <span class="info-label">包间</span>
                <span class="info-value">${booking.room.name}</span>
              </div>
              <div class="info-row">
                <span class="info-label">日期</span>
                <span class="info-value">${booking.date}</span>
              </div>
              <div class="info-row">
                <span class="info-label">时间</span>
                <span class="info-value">${booking.startTime} - ${booking.endTime}</span>
              </div>
              <div class="info-row">
                <span class="info-label">用餐人数</span>
                <span class="info-value">${booking.guestCount} 人</span>
              </div>
            </div>
            <div class="footer">
              <p>寻味而至，不负相遇</p>
              <p>© 韩姐海鲜大排档</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `

    res.set('Content-Type', 'text/html')
    res.send(html)
  } catch (error) {
    res.status(500).json({ message: '生成邀请函失败' })
  }
})

app.use('/invitation', invitationRouter)

app.use(errorHandler)

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`服务器运行在端口 ${PORT}`)
  })
}

export default app