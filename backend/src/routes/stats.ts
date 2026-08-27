import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authMiddleware } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

router.get('/', authMiddleware, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0]

    const [
      totalRooms,
      totalBookings,
      totalCustomers,
      todayBookings,
    ] = await Promise.all([
      prisma.room.count(),
      prisma.booking.count(),
      prisma.customer.count(),
      prisma.booking.count({ where: { date: today } }),
    ])

    res.json({
      totalRooms,
      totalBookings,
      totalCustomers,
      todayBookings,
    })
  } catch (error) {
    res.status(500).json({ message: '获取统计信息失败' })
  }
})

export default router