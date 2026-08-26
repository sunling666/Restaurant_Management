import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const rooms = await prisma.room.findMany({
      orderBy: { createdAt: 'desc' },
    })
    res.json(rooms)
  } catch (error) {
    res.status(500).json({ message: '获取包间列表失败' })
  }
})

router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { name, capacity, description, isAvailable } = req.body

    if (!name || !capacity) {
      return res.status(400).json({ message: '包间名称和容量为必填项' })
    }

    const room = await prisma.room.create({
      data: {
        name,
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
    const { name, capacity, description, isAvailable } = req.body

    if (!name || !capacity) {
      return res.status(400).json({ message: '包间名称和容量为必填项' })
    }

    const room = await prisma.room.update({
      where: { id: req.params.id },
      data: {
        name,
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

router.delete('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    await prisma.room.delete({
      where: { id: req.params.id },
    })
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ message: '删除包间失败' })
  }
})

export default router