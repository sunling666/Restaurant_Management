import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const page = parseInt(String(req.query.page || '1'))
    const pageSize = parseInt(String(req.query.pageSize || '10'))
    const skip = (page - 1) * pageSize

    const [rooms, total] = await Promise.all([
      prisma.room.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      prisma.room.count(),
    ])

    res.json({ data: rooms, total, page, pageSize })
  } catch (error) {
    res.status(500).json({ message: '获取包间列表失败' })
  }
})

router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { name, type, capacity, description, isAvailable } = req.body

    if (!name || !type || !capacity) {
      return res.status(400).json({ message: '包间名称、类型和容量为必填项' })
    }

    const existingRoom = await prisma.room.findFirst({
      where: { name },
    })

    if (existingRoom) {
      return res.status(409).json({ message: '包间名称已存在' })
    }

    const room = await prisma.room.create({
      data: {
        name,
        type,
        capacity: parseInt(capacity),
        description,
        isAvailable: isAvailable ?? true,
      },
    })

    res.status(201).json(room)
  } catch (error) {
    res.status(500).json({ message: '创建包间失败' })
  }
})

router.put('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { name, type, capacity, description, isAvailable } = req.body

    if (!name || !type || !capacity) {
      return res.status(400).json({ message: '包间名称、类型和容量为必填项' })
    }

    const existingRoom = await prisma.room.findFirst({
      where: {
        name,
        id: { not: req.params.id },
      },
    })

    if (existingRoom) {
      return res.status(409).json({ message: '包间名称已存在' })
    }

    const room = await prisma.room.update({
      where: { id: req.params.id },
      data: {
        name,
        type,
        capacity: parseInt(capacity),
        description,
        isAvailable: isAvailable ?? true,
      },
    })

    res.json(room)
  } catch (error) {
    res.status(500).json({ message: '更新包间失败' })
  }
})

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const bookingCount = await prisma.booking.count({
      where: { roomId: req.params.id },
    })

    if (bookingCount > 0) {
      await prisma.booking.deleteMany({
        where: { roomId: req.params.id },
      })
    }

    await prisma.room.delete({
      where: { id: req.params.id },
    })
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ message: '删除包间失败' })
  }
})

router.get('/available', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const date = String(req.query.date || '').trim()
    const startTime = String(req.query.startTime || '').trim()
    const endTime = String(req.query.endTime || '').trim()
    const guestCount = parseInt(String(req.query.guestCount || '0'))

    if (!date || !startTime || !endTime || !guestCount) {
      return res.status(400).json({ message: '日期、开始时间、结束时间和用餐人数为必填项' })
    }

    const conflictingBookings = await prisma.booking.findMany({
      where: {
        date,
        OR: [
          { AND: [{ startTime: { lte: endTime } }, { endTime: { gte: startTime } }] },
        ],
      },
      select: { roomId: true },
    })

    const bookedRoomIds = Array.from(new Set(conflictingBookings.map((b) => b.roomId)))

    const availableRooms = await prisma.room.findMany({
      where: {
        isAvailable: true,
        capacity: { gte: guestCount },
        ...(bookedRoomIds.length > 0 ? { id: { notIn: bookedRoomIds } } : {}),
      },
      orderBy: { capacity: 'asc' },
    })

    res.json(availableRooms)
  } catch (error) {
    res.status(500).json({ message: '查询可用包间失败' })
  }
})

export default router