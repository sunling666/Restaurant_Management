import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import nodemailer from 'nodemailer'

const router = Router()
const prisma = new PrismaClient()

router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { roomId, customerId, date, status, search, sortBy, sortOrder } = req.query
    const page = parseInt(String(req.query.page || '1'))
    const pageSize = parseInt(String(req.query.pageSize || '10'))
    const skip = (page - 1) * pageSize

    const where: any = {}

    if (roomId) {
      where.roomId = String(roomId)
    }

    if (customerId) {
      where.customerId = String(customerId)
    }

    if (date) {
      where.date = String(date)
    }

    if (status) {
      where.status = String(status)
    }

    if (search) {
      where.OR = [
        { customer: { name: { contains: String(search) } } },
        { customer: { phone: { contains: String(search) } } },
        { notes: { contains: String(search) } },
      ]
    }

    const orderBy: any = {}

    if (sortBy === 'date') {
      orderBy.date = sortOrder === 'asc' ? 'asc' : 'desc'
    } else {
      orderBy.createdAt = 'desc'
    }

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        include: {
          room: true,
          customer: true,
        },
        orderBy,
        skip,
        take: pageSize,
      }),
      prisma.booking.count({ where }),
    ])
    res.json({ data: bookings, total, page, pageSize })
  } catch (error) {
    res.status(500).json({ message: '获取预定列表失败' })
  }
})

router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { roomId, customerId, customerName, customerPhone, date, startTime, endTime, guestCount, notes } = req.body

    if (!roomId || !date || !startTime || !endTime || !guestCount) {
      return res.status(400).json({ message: '请填写所有必填字段' })
    }

    let finalCustomerId = customerId

    if (!finalCustomerId && customerName && customerPhone) {
      const existingCustomer = await prisma.customer.findFirst({
        where: { phone: customerPhone },
      })

      if (existingCustomer) {
        finalCustomerId = existingCustomer.id
      } else {
        const newCustomer = await prisma.customer.create({
          data: { name: customerName, phone: customerPhone, email: null },
        })
        finalCustomerId = newCustomer.id
      }
    }

    if (!finalCustomerId) {
      return res.status(400).json({ message: '请选择客户或填写客户姓名和手机号' })
    }

    if (startTime >= endTime) {
      return res.status(400).json({ message: '结束时间必须晚于开始时间' })
    }

    const conflict = await prisma.booking.findFirst({
      where: {
        roomId,
        date,
        AND: [
          { startTime: { lt: endTime } },
          { endTime: { gt: startTime } },
        ],
      },
    })

    if (conflict) {
      return res.status(409).json({ message: '该包间在该时间段已被预定' })
    }

    const booking = await prisma.booking.create({
      data: {
        roomId,
        customerId: finalCustomerId,
        date,
        startTime,
        endTime,
        guestCount: parseInt(guestCount),
        notes,
      },
      include: {
        room: true,
        customer: true,
      },
    })

    res.status(201).json(booking)
  } catch (error) {
    res.status(500).json({ message: '创建预定失败' })
  }
})

router.put('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { roomId, customerId, customerName, customerPhone, date, startTime, endTime, guestCount, notes, status } = req.body

    if (!roomId || !date || !startTime || !endTime || !guestCount) {
      return res.status(400).json({ message: '请填写所有必填字段' })
    }

    let finalCustomerId = customerId

    if (!finalCustomerId && customerName && customerPhone) {
      const existingCustomer = await prisma.customer.findFirst({
        where: { phone: customerPhone },
      })

      if (existingCustomer) {
        finalCustomerId = existingCustomer.id
      } else {
        const newCustomer = await prisma.customer.create({
          data: { name: customerName, phone: customerPhone, email: null },
        })
        finalCustomerId = newCustomer.id
      }
    }

    if (!finalCustomerId) {
      return res.status(400).json({ message: '请选择客户或填写客户姓名和手机号' })
    }

    if (startTime >= endTime) {
      return res.status(400).json({ message: '结束时间必须晚于开始时间' })
    }

    const conflict = await prisma.booking.findFirst({
      where: {
        roomId,
        date,
        id: { not: req.params.id },
        AND: [
          { startTime: { lt: endTime } },
          { endTime: { gt: startTime } },
        ],
      },
    })

    if (conflict) {
      return res.status(409).json({ message: '该包间在该时间段已被预定' })
    }

    const booking = await prisma.booking.update({
      where: { id: req.params.id },
      data: {
        roomId,
        customerId: finalCustomerId,
        date,
        startTime,
        endTime,
        guestCount: parseInt(guestCount),
        notes,
        ...(status && { status }),
      },
      include: {
        room: true,
        customer: true,
      },
    })

    res.json(booking)
  } catch (error) {
    res.status(500).json({ message: '更新预定失败' })
  }
})

router.delete('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    await prisma.booking.delete({
      where: { id: req.params.id },
    })
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ message: '删除预定失败' })
  }
})

router.post('/:id/cancel', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const booking = await prisma.booking.findUnique({
      where: { id: req.params.id },
    })

    if (!booking) {
      return res.status(404).json({ message: '预定不存在' })
    }

    const updated = await prisma.booking.update({
      where: { id: req.params.id },
      data: { status: 'cancelled' },
      include: { room: true, customer: true },
    })

    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: '取消预定失败' })
  }
})

router.post('/:id/checkin', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const booking = await prisma.booking.findUnique({
      where: { id: req.params.id },
    })

    if (!booking) {
      return res.status(404).json({ message: '预定不存在' })
    }

    if (booking.status !== 'pending') {
      return res.status(400).json({ message: '只能确认待到客的预定' })
    }

    const updated = await prisma.booking.update({
      where: { id: req.params.id },
      data: { status: 'dining' },
      include: { room: true, customer: true },
    })

    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: '确认到客失败' })
  }
})

router.post('/:id/complete', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const booking = await prisma.booking.findUnique({
      where: { id: req.params.id },
    })

    if (!booking) {
      return res.status(404).json({ message: '预定不存在' })
    }

    if (booking.status !== 'dining') {
      return res.status(400).json({ message: '只能结束用餐中的预定' })
    }

    const updated = await prisma.booking.update({
      where: { id: req.params.id },
      data: { status: 'completed' },
      include: { room: true, customer: true },
    })

    res.json(updated)
  } catch (error) {
    res.status(500).json({ message: '结束用餐失败' })
  }
})

router.patch('/:id/release-room', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const booking = await prisma.booking.findUnique({
      where: { id: req.params.id },
    })

    if (!booking) {
      return res.status(404).json({ message: '预定不存在' })
    }

    await prisma.room.update({
      where: { id: booking.roomId },
      data: { isAvailable: true },
    })

    res.json({ message: '包间已释放' })
  } catch (error) {
    res.status(500).json({ message: '释放包间失败' })
  }
})

router.get('/:id/invitation', authMiddleware, async (req: AuthRequest, res) => {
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
            background-image: url('https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=premium+seafood+restaurant+interior+ambient+lighting+ocean+view+dark+elegant&image_size=portrait_4_3');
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
              <div class="status-badge">邀请函</div>
            </div>
            <div class="title-area">
              <h1>诚挚邀请</h1>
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
              <p>期待您的莅临，共度美好时光</p>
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

router.post('/:id/send-invitation', authMiddleware, async (req: AuthRequest, res) => {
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

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })

    const mailOptions = {
      from: {
        name: process.env.SMTP_FROM_NAME || '餐厅预定系统',
        address: process.env.SMTP_FROM_ADDRESS || 'noreply@restaurant.com',
      },
      to: booking.customer.email,
      subject: `您的包间预定确认 - ${booking.room.name}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .info-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
            .label { font-weight: bold; color: #667eea; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
            .btn { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>预定确认</h1>
            <p>感谢您的预定</p>
          </div>
          <div class="content">
            <p>尊敬的 <strong>${booking.customer.name}</strong>，您好！</p>
            <p>您的包间预定已确认，详细信息如下：</p>

            <div class="info-row">
              <span class="label">包间：</span>
              <span>${booking.room.name}</span>
            </div>
            <div class="info-row">
              <span class="label">日期：</span>
              <span>${booking.date}</span>
            </div>
            <div class="info-row">
              <span class="label">时间：</span>
              <span>${booking.startTime} - ${booking.endTime}</span>
            </div>
            <div class="info-row">
              <span class="label">人数：</span>
              <span>${booking.guestCount}人</span>
            </div>
            <div class="info-row">
              <span class="label">状态：</span>
              <span style="color: green; font-weight: bold;">已确认</span>
            </div>

            ${booking.notes ? `<p><strong>备注：</strong>${booking.notes}</p>` : ''}

            <p>如有任何问题，请与我们联系。</p>
            <p style="text-align: center;">
              <a href="tel:1234567890" class="btn">联系我们</a>
            </p>
          </div>
          <div class="footer">
            <p>此邮件由系统自动发送，请勿回复。</p>
            <p>© 2024 餐厅预定系统</p>
          </div>
        </body>
        </html>
      `,
    }

    await transporter.sendMail(mailOptions)

    await prisma.booking.update({
      where: { id: req.params.id },
      data: { status: 'confirmed' },
    })

    res.json({ message: '邀请函发送成功', invitationUrl })
  } catch (error: any) {
    console.error('发送邮件失败:', error)
    res.status(500).json({ message: '发送邀请函失败，请检查邮件配置' })
  }
})

export default router