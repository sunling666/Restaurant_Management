import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authMiddleware } from '../middleware/auth'
import {
  customerListQuerySchema,
  customerSearchQuerySchema,
  createCustomerSchema,
  updateCustomerSchema,
} from '../validation'
import { z } from 'zod'

const router = Router()
const prisma = new PrismaClient()
const idSchema = z.object({ id: z.string().uuid() })

router.get('/', authMiddleware, async (req, res, next) => {
  try {
    const { page, pageSize } = customerListQuerySchema.parse(req.query)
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
          _count: { select: { bookings: true } },
        },
      }),
      prisma.customer.count(),
    ])
    const result = customers.map((c) => ({ ...c, bookingCount: c._count.bookings }))
    res.json({ data: result, total, page, pageSize })
  } catch (e) { next(e) }
})

router.post('/', authMiddleware, async (req, res, next) => {
  try {
    const data = createCustomerSchema.parse(req.body)
    const existing = await prisma.customer.findUnique({ where: { phone: data.phone }, select: { id: true } })
    if (existing) return res.status(409).json({ message: '该手机号已存在，请使用其他号码' })
    const customer = await prisma.customer.create({ data })
    res.status(201).json(customer)
  } catch (e) { next(e) }
})

router.put('/:id', authMiddleware, async (req, res, next) => {
  try {
    const { id } = idSchema.parse(req.params)
    const data = updateCustomerSchema.parse(req.body)
    const existing = await prisma.customer.findFirst({
      where: { phone: data.phone, id: { not: id } }, select: { id: true },
    })
    if (existing) return res.status(409).json({ message: '该手机号已被其他客户使用，请更换号码' })
    const customer = await prisma.customer.update({ where: { id }, data })
    res.json(customer)
  } catch (e) { next(e) }
})

router.delete('/:id', authMiddleware, async (req, res, next) => {
  try {
    const { id } = idSchema.parse(req.params)
    await prisma.customer.delete({ where: { id } })
    res.status(204).send()
  } catch (e) { next(e) }
})

router.get('/search', authMiddleware, async (req, res, next) => {
  try {
    const { q } = customerSearchQuerySchema.parse(req.query)
    const customers = await prisma.customer.findMany({
      where: { OR: [{ name: { contains: q } }, { phone: { contains: q } }] },
      take: 20,
      orderBy: { createdAt: 'desc' },
    })
    res.json(customers)
  } catch (e) { next(e) }
})

export default router
