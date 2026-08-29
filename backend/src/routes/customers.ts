import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authMiddleware } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

router.get('/', authMiddleware, async (req, res) => {
  try {
    const page = parseInt(String(req.query.page || '1'))
    const pageSize = parseInt(String(req.query.pageSize || '10'))
    const skip = (page - 1) * pageSize

    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
        select: {
          id: true,
          name: true,
          phone: true,
          createdAt: true,
          notes: true,
          _count: {
            select: { bookings: true },
          },
        },
      }),
      prisma.customer.count(),
    ])

    const result = customers.map((customer) => ({
      ...customer,
      bookingCount: customer._count.bookings,
    }))
    res.json({ data: result, total, page, pageSize })
  } catch (error) {
    res.status(500).json({ message: '获取客户列表失败' })
  }
})

router.post('/', authMiddleware, async (req, res) => {
  try {
    const { name, phone, notes } = req.body

    if (!name || !phone) {
      return res.status(400).json({ message: '姓名和电话为必填项' })
    }

    const customer = await prisma.customer.create({
      data: { name, phone, notes: notes || null },
    })

    res.status(201).json(customer)
  } catch (error) {
    res.status(500).json({ message: '创建客户失败' })
  }
})

router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { name, phone, notes } = req.body

    if (!name || !phone) {
      return res.status(400).json({ message: '姓名和电话为必填项' })
    }

    const customer = await prisma.customer.update({
      where: { id: req.params.id },
      data: { name, phone, notes: notes || null },
    })

    res.json(customer)
  } catch (error) {
    res.status(500).json({ message: '更新客户失败' })
  }
})

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    await prisma.customer.delete({
      where: { id: req.params.id },
    })
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ message: '删除客户失败' })
  }
})

router.get('/search', authMiddleware, async (req: any, res) => {
  try {
    const q = String(req.query.q || '').trim()
    if (!q) {
      return res.json([])
    }
    const customers = await prisma.customer.findMany({
      where: {
        OR: [
          { name: { contains: q } },
          { phone: { contains: q } },
        ],
      },
      take: 20,
      orderBy: { createdAt: 'desc' },
    })
    res.json(customers)
  } catch (error) {
    res.status(500).json({ message: '客户搜索失败' })
  }
})

export default router
