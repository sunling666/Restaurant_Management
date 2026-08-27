import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authMiddleware } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

router.get('/', authMiddleware, async (req, res) => {
  try {
    const customers = await prisma.customer.findMany({
      orderBy: { createdAt: 'desc' },
    })
    res.json(customers)
  } catch (error) {
    res.status(500).json({ message: '获取客户列表失败' })
  }
})

router.post('/', authMiddleware, async (req, res) => {
  try {
    const { name, email, phone } = req.body

    if (!name || !email || !phone) {
      return res.status(400).json({ message: '姓名、邮箱和电话为必填项' })
    }

    const customer = await prisma.customer.create({
      data: { name, email, phone },
    })

    res.status(201).json(customer)
  } catch (error) {
    res.status(500).json({ message: '创建客户失败' })
  }
})

router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { name, email, phone } = req.body

    if (!name || !email || !phone) {
      return res.status(400).json({ message: '姓名、邮箱和电话为必填项' })
    }

    const customer = await prisma.customer.update({
      where: { id: req.params.id },
      data: { name, email, phone },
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

export default router