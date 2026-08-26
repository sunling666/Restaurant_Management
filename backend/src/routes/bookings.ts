import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import nodemailer from 'nodemailer'

const router = Router()
const prisma = new PrismaClient()

router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      include: {
        room: true,
        customer: true,
      },
      orderBy: { date: 'desc' },
    })
    res.json(bookings)
  } catch (error) {
    res.status(500).json({ message: '获取预定列表失败' })
  }
})

router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { roomId, customerId, date, startTime, endTime, guestCount, notes } = req.body

    if (!roomId || !customerId || !date || !startTime || !endTime || !guestCount) {
      return res.status(400).json({ message: '请填写所有必填字段' })
    }

    const booking = await prisma.booking.create({
      data: {
        roomId,
        customerId,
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
    const { roomId, customerId, date, startTime, endTime, guestCount, notes, status } = req.body

    const booking = await prisma.booking.update({
      where: { id: req.params.id },
      data: {
        roomId,
        customerId,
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

    res.json({ message: '邀请函发送成功' })
  } catch (error: any) {
    console.error('发送邮件失败:', error)
    res.status(500).json({ message: '发送邀请函失败，请检查邮件配置' })
  }
})

export default router