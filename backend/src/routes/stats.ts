import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authMiddleware } from '../middleware/auth'
import { z } from 'zod'

const router = Router()
const prisma = new PrismaClient()
const statsQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).default(new Date().toISOString().split('T')[0]).optional().or(z.undefined()),
})

router.get('/', authMiddleware, async (req, res, next) => {
  try {
    const q = statsQuerySchema.parse(req.query)
    const today = q.date || new Date().toISOString().split('T')[0]
    const [totalRooms, totalBookings, totalCustomers, todayBookings] = await Promise.all([
      prisma.room.count(),
      prisma.booking.count(),
      prisma.customer.count(),
      prisma.booking.count({ where: { date: today } }),
    ])
    res.json({ totalRooms, totalBookings, totalCustomers, todayBookings })
  } catch (e) { next(e) }
})

export default router
