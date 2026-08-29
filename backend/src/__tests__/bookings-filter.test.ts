import request from 'supertest'
import { PrismaClient } from '@prisma/client'
import jwt from 'jsonwebtoken'
import app from '../index'

const prisma = new PrismaClient()
const JWT_SECRET = process.env.JWT_SECRET || 'test-secret'

function authHeader() {
  const payload = { userId: 'user-1', username: 'tester', role: 'staff' }
  return { Authorization: `Bearer ${jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' })}` }
}

describe('Bookings filter API', () => {
  let customerId: string
  let roomId: string
  let bookingId: string

  beforeAll(async () => {
    await prisma.booking.deleteMany()
    await prisma.customer.deleteMany()
    await prisma.room.deleteMany()

    const customer = await prisma.customer.create({ data: { name: '测试客户', phone: '13800138000', email: null } })
    customerId = customer.id

    const room = await prisma.room.create({ data: { name: '测试包间', type: 'medium', capacity: 8, description: '测试' } })
    roomId = room.id

    const booking = await prisma.booking.create({
      data: {
        roomId,
        customerId,
        date: '2026-08-29',
        startTime: '18:00',
        endTime: '20:00',
        guestCount: 4,
        notes: '测试备注',
        status: 'pending',
      },
    })
    bookingId = booking.id
  })

  afterAll(async () => {
    await prisma.booking.deleteMany()
    await prisma.customer.deleteMany()
    await prisma.room.deleteMany()
    await prisma.$disconnect()
  })

  it('should return all bookings without filters', async () => {
    const res = await request(app).get('/api/bookings').set(authHeader())
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body.data)).toBe(true)
    expect(res.body.data.length).toBeGreaterThanOrEqual(1)
  })

  it('should filter by roomId', async () => {
    const res = await request(app).get('/api/bookings').query({ roomId }).set(authHeader())
    expect(res.status).toBe(200)
    expect(res.body.data.every((b: any) => b.roomId === roomId)).toBe(true)
  })

  it('should filter by date', async () => {
    const res = await request(app).get('/api/bookings').query({ date: '2026-08-29' }).set(authHeader())
    expect(res.status).toBe(200)
    expect(res.body.data.every((b: any) => b.date === '2026-08-29')).toBe(true)
  })

  it('should filter by status', async () => {
    const res = await request(app).get('/api/bookings').query({ status: 'pending' }).set(authHeader())
    expect(res.status).toBe(200)
    expect(res.body.data.every((b: any) => b.status === 'pending')).toBe(true)
  })

  it('should search by customer name', async () => {
    const res = await request(app).get('/api/bookings').query({ search: '测试客户' }).set(authHeader())
    expect(res.status).toBe(200)
    expect(res.body.data.some((b: any) => b.customer.name === '测试客户')).toBe(true)
  })

  it('should combine multiple filters', async () => {
    const res = await request(app).get('/api/bookings').query({ roomId, date: '2026-08-29', status: 'pending' }).set(authHeader())
    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThanOrEqual(1)
    expect(res.body.data.every((b: any) => b.roomId === roomId && b.date === '2026-08-29' && b.status === 'pending')).toBe(true)
  })
})
