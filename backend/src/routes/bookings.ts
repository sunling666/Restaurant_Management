import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import nodemailer from 'nodemailer'
import {
  bookingListQuerySchema,
  createBookingSchema,
  updateBookingSchema,
} from '../validation'
import { z } from 'zod'
import { escapeHtml, escapeAttr } from '../utils/escape'

const router = Router()
const prisma = new PrismaClient()
const idSchema = z.object({ id: z.string().uuid() })

router.get('/', authMiddleware, async (req: AuthRequest, res, next) => {
  try {
    const query = bookingListQuerySchema.parse(req.query)
    const where: any = {}
    if (query.roomId) where.roomId = query.roomId
    if (query.customerId) where.customerId = query.customerId
    if (query.date) where.date = query.date
    if (query.status) where.status = query.status
    if (query.search) {
      where.OR = [
        { customer: { name: { contains: query.search } } },
        { customer: { phone: { contains: query.search } } },
        { notes: { contains: query.search } },
      ]
    }
    const orderBy: any = query.sortBy === 'date' ? { date: query.sortOrder } : { createdAt: query.sortOrder }
    const skip = (query.page - 1) * query.pageSize
    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({ where, include: { room: true, customer: true }, orderBy, skip, take: query.pageSize }),
      prisma.booking.count({ where }),
    ])
    res.json({ data: bookings, total, page: query.page, pageSize: query.pageSize })
  } catch (e) { next(e) }
})

router.post('/', authMiddleware, async (req: AuthRequest, res, next) => {
  try {
    const body = createBookingSchema.parse(req.body)
    let finalCustomerId = body.customerId
    if (!finalCustomerId && body.customerName && body.customerPhone) {
      const existingCustomer = await prisma.customer.findUnique({
        where: { phone: body.customerPhone },
        select: { id: true },
      })
      if (existingCustomer) finalCustomerId = existingCustomer.id
      else {
        const newCustomer = await prisma.customer.create({
          data: { name: body.customerName, phone: body.customerPhone, email: null },
          select: { id: true },
        })
        finalCustomerId = newCustomer.id
      }
    }
    if (!finalCustomerId) {
      return res.status(400).json({ message: '请选择客户或填写客户姓名和手机号' })
    }
    const conflict = await prisma.booking.findFirst({
      where: {
        roomId: body.roomId,
        date: body.date,
        startTime: { lt: body.endTime },
        endTime: { gt: body.startTime },
      },
      select: { id: true },
    })
    if (conflict) return res.status(409).json({ message: '该包间在该时间段已被预订' })

    const booking = await prisma.booking.create({
      data: {
        roomId: body.roomId,
        customerId: finalCustomerId,
        date: body.date,
        startTime: body.startTime,
        endTime: body.endTime,
        guestCount: body.guestCount,
        notes: body.notes ?? null,
      },
      include: { room: true, customer: true },
    })
    res.status(201).json(booking)
  } catch (e) { next(e) }
})

router.put('/:id', authMiddleware, async (req: AuthRequest, res, next) => {
  try {
    const { id } = idSchema.parse(req.params)
    const body = updateBookingSchema.parse(req.body)
    let finalCustomerId = body.customerId
    if (!finalCustomerId && body.customerName && body.customerPhone) {
      const existingCustomer = await prisma.customer.findUnique({
        where: { phone: body.customerPhone }, select: { id: true },
      })
      if (existingCustomer) finalCustomerId = existingCustomer.id
      else {
        const newCustomer = await prisma.customer.create({
          data: { name: body.customerName, phone: body.customerPhone, email: null },
          select: { id: true },
        })
        finalCustomerId = newCustomer.id
      }
    }
    if (!finalCustomerId) return res.status(400).json({ message: '请选择客户或填写客户姓名和手机号' })

    const conflict = await prisma.booking.findFirst({
      where: {
        roomId: body.roomId,
        date: body.date,
        id: { not: id },
        startTime: { lt: body.endTime },
        endTime: { gt: body.startTime },
      },
      select: { id: true },
    })
    if (conflict) return res.status(409).json({ message: '该包间在该时间段已被预订' })

    const booking = await prisma.booking.update({
      where: { id },
      data: {
        roomId: body.roomId,
        customerId: finalCustomerId,
        date: body.date,
        startTime: body.startTime,
        endTime: body.endTime,
        guestCount: body.guestCount,
        notes: body.notes ?? null,
        ...(body.status ? { status: body.status } : {}),
      },
      include: { room: true, customer: true },
    })
    res.json(booking)
  } catch (e) { next(e) }
})

router.delete('/:id', authMiddleware, async (req, res, next) => {
  try {
    const { id } = idSchema.parse(req.params)
    await prisma.booking.delete({ where: { id } })
    res.status(204).send()
  } catch (e) { next(e) }
})

router.post('/:id/cancel', authMiddleware, async (req: AuthRequest, res, next) => {
  try {
    const { id } = idSchema.parse(req.params)
    const booking = await prisma.booking.findUnique({ where: { id }, select: { id: true, status: true } })
    if (!booking) return res.status(404).json({ message: '预订不存在' })
    const updated = await prisma.booking.update({
      where: { id }, data: { status: 'cancelled' }, include: { room: true, customer: true },
    })
    res.json(updated)
  } catch (e) { next(e) }
})

router.post('/:id/checkin', authMiddleware, async (req: AuthRequest, res, next) => {
  try {
    const { id } = idSchema.parse(req.params)
    const booking = await prisma.booking.findUnique({ where: { id }, select: { id: true, status: true } })
    if (!booking) return res.status(404).json({ message: '预订不存在' })
    if (booking.status !== 'pending') return res.status(400).json({ message: '只能确认待到客的预订' })
    const updated = await prisma.booking.update({
      where: { id }, data: { status: 'dining' }, include: { room: true, customer: true },
    })
    res.json(updated)
  } catch (e) { next(e) }
})

router.post('/:id/complete', authMiddleware, async (req: AuthRequest, res, next) => {
  try {
    const { id } = idSchema.parse(req.params)
    const booking = await prisma.booking.findUnique({ where: { id }, select: { id: true, status: true } })
    if (!booking) return res.status(404).json({ message: '预订不存在' })
    if (booking.status !== 'dining') return res.status(400).json({ message: '只能结束用餐中的预订' })
    const updated = await prisma.booking.update({
      where: { id }, data: { status: 'completed' }, include: { room: true, customer: true },
    })
    res.json(updated)
  } catch (e) { next(e) }
})

router.patch('/:id/release-room', authMiddleware, async (req: AuthRequest, res, next) => {
  try {
    const { id } = idSchema.parse(req.params)
    const booking = await prisma.booking.findUnique({ where: { id }, select: { id: true, roomId: true } })
    if (!booking) return res.status(404).json({ message: '预订不存在' })
    await prisma.room.update({ where: { id: booking.roomId }, data: { isAvailable: true } })
    res.json({ message: '包间已释放' })
  } catch (e) { next(e) }
})

router.get('/:id/invitation', authMiddleware, async (req: AuthRequest, res, next) => {
  try {
    const { id } = idSchema.parse(req.params)
    const booking = await prisma.booking.findUnique({ where: { id }, include: { room: true, customer: true } })
    if (!booking) return res.status(404).json({ message: '预订不存在' })

    const origin = process.env.FRONTEND_URL || `${req.protocol}://${req.get('host')}`
    const invitationUrl = `${origin}/invitation/${booking.id}`

    const safeRoomName = escapeHtml(booking.room.name)
    const safeCustomerName = escapeHtml(booking.customer.name)
    const safeDate = escapeHtml(booking.date)
    const safeStartTime = escapeHtml(booking.startTime)
    const safeEndTime = escapeHtml(booking.endTime)
    const safeGuestCount = escapeHtml(booking.guestCount)
    const safeLinkAttr = escapeAttr(invitationUrl)

    const html = `
      <!DOCTYPE html>
      <html lang="zh-CN">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>邀请函</title>
      </head>
      <body>
        <div style="padding:24px;">
          <h3>邀请函：${safeRoomName}</h3>
          <p>客户：${safeCustomerName}</p>
          <p>日期：${safeDate}</p>
          <p>时间：${safeStartTime} - ${safeEndTime}</p>
          <p>人数：${safeGuestCount}</p>
          <p><a rel="noopener noreferrer" href="${safeLinkAttr}">分享链接：${safeLinkAttr}</a></p>
        </div>
      </body>
      </html>
    `
    res.set('Content-Type', 'text/html; charset=utf-8')
    res.send(html)

    try {
      const smtpHost = process.env.SMTP_HOST
      if (smtpHost && (booking.customer as any).email) {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: Number(process.env.SMTP_PORT || 465),
          secure: String(process.env.SMTP_SECURE || 'true') === 'true',
          auth: (process.env.SMTP_USER && process.env.SMTP_PASS) ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
        } as any)
        await transporter.sendMail({
          from: process.env.SMTP_FROM || '"餐厅预订" <noreply@localhost>',
          to: (booking.customer as any).email,
          subject: `邀请函 - ${booking.room.name}`,
          html,
        })
      }
    } catch (_mailErr) {
      // 静默：邮件失败不影响拿到邀请函分享链接
    }
  } catch (e) { next(e) }
})

export default router
