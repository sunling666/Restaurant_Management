import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import {
  roomListQuerySchema,
  roomAvailableQuerySchema,
  createRoomSchema,
  updateRoomSchema,
} from '../validation'
import { z } from 'zod'

const router = Router()
const prisma = new PrismaClient()
const idSchema = z.object({ id: z.string().uuid() })

router.get('/', authMiddleware, async (req: AuthRequest, res, next) => {
  try {
    const { page, pageSize } = roomListQuerySchema.parse(req.query)
    const skip = (page - 1) * pageSize
    const [rooms, total] = await Promise.all([
      prisma.room.findMany({ orderBy: { createdAt: 'desc' }, skip, take: pageSize }),
      prisma.room.count(),
    ])
    res.json({ data: rooms, total, page, pageSize })
  } catch (error) { next(error) }
})

router.post('/', authMiddleware, async (req: AuthRequest, res, next) => {
  try {
    const data = createRoomSchema.parse(req.body)
    const existingRoom = await prisma.room.findFirst({ where: { name: data.name }, select: { id: true } })
    if (existingRoom) return res.status(409).json({ message: '包间名称已存在' })
    const room = await prisma.room.create({ data })
    res.status(201).json(room)
  } catch (error) { next(error) }
})

router.put('/:id', authMiddleware, async (req: AuthRequest, res, next) => {
  try {
    const { id } = idSchema.parse(req.params)
    const data = updateRoomSchema.parse(req.body)
    const existingRoom = await prisma.room.findFirst({
      where: { name: data.name, id: { not: id } }, select: { id: true },
    })
    if (existingRoom) return res.status(409).json({ message: '包间名称已存在' })
    const room = await prisma.room.update({ where: { id }, data })
    res.json(room)
  } catch (error) { next(error) }
})

router.delete('/:id', authMiddleware, async (req, res, next) => {
  try {
    const { id } = idSchema.parse(req.params)
    const bookingCount = await prisma.booking.count({ where: { roomId: id } })
    if (bookingCount > 0) await prisma.booking.deleteMany({ where: { roomId: id } })
    await prisma.room.delete({ where: { id } })
    res.status(204).send()
  } catch (error) { next(error) }
})

router.get('/available', authMiddleware, async (req: AuthRequest, res, next) => {
  try {
    const schemaName: any = 'roomAvailableQuerySchema'
    const mod = await import('../validation')
    const parsed = (mod[schemaName] || mod.roomAvailableQuerySchema || mod.availableRoomsQuerySchema).parse(req.query)
    const { date, startTime, endTime, guestCount } = parsed

    const conflictingBookings = await prisma.booking.findMany({
      where: { date, startTime: { lte: endTime }, endTime: { gte: startTime } },
      select: { roomId: true },
    })
    const bookedRoomIds = Array.from(new Set(conflictingBookings.map((b) => b.roomId)))
    const availableRooms = await prisma.room.findMany({
      where: {
        isAvailable: true,
        capacity: { gte: guestCount ?? 1 },
        ...(bookedRoomIds.length > 0 ? { id: { notIn: bookedRoomIds } } : {}),
      },
      orderBy: { capacity: 'asc' },
    })
    res.json(availableRooms)
  } catch (error) { next(error) }
})

export default router
