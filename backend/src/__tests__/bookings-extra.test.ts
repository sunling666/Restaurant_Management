import request from 'supertest'
import { PrismaClient } from '@prisma/client'
import jwt from 'jsonwebtoken'
import app from '../index'

const prisma = new PrismaClient()

const JWT_SECRET = process.env.JWT_SECRET || 'test-secret'
function authHeader(extra?: object) {
  const payload = { userId: 'user-1', username: 'tester', role: 'staff', ...extra }
  return { Authorization: `Bearer ${jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' })}` }
}

describe('Bookings extra flows', () => {
  let createdCustomerId: string
  let createdRoomId: string

  beforeEach(async () => {
    const customer = await prisma.customer.create({ data: { name: '张三', email: 'zhangsan@example.com', phone: '13800138000' } })
    createdCustomerId = customer.id

    const room = await prisma.room.create({ data: { name: '测试包间A', type: 'medium', capacity: 8 } })
    createdRoomId = room.id
  })

  afterEach(async () => {
    await prisma.booking.deleteMany({ where: { roomId: createdRoomId } })
    await prisma.room.delete({ where: { id: createdRoomId } })
    await prisma.customer.delete({ where: { id: createdCustomerId } })
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('should reject booking when times overlap', async () => {
    const payload = {
      roomId: createdRoomId,
      customerId: createdCustomerId,
      date: '2026-08-28',
      startTime: '18:00',
      endTime: '20:00',
      guestCount: 4,
      notes: '',
    }

    await prisma.booking.create({
      data: payload,
    })

    const res = await request(app).post('/api/bookings').set(authHeader()).send(payload)
    expect(res.status).toBe(409)
    expect(res.body.message).toContain('已被预订')
  })

  it('should reject booking when end time is not after start time', async () => {
    const res = await request(app)
      .post('/api/bookings')
      .set(authHeader())
      .send({
        roomId: createdRoomId,
        customerId: createdCustomerId,
        date: '2026-08-28',
        startTime: '20:00',
        endTime: '18:00',
        guestCount: 4,
        notes: '',
      })

    expect(res.status).toBe(400)
    expect(res.body.message).toContain('结束时间')
  })

  it('should search customers by name or phone', async () => {
    const res = await request(app).get('/api/customers/search').query({ q: '张三' }).set(authHeader())
    expect(res.status).toBe(200)
    expect(res.body.length).toBeGreaterThanOrEqual(1)
    expect(res.body[0].phone).toContain('13800138000')
  })

  it('should return available rooms with no conflicts', async () => {
    const res = await request(app)
      .get('/api/rooms/available')
      .query({ date: '2026-08-29', startTime: '10:00', endTime: '12:00', guestCount: 2 })
      .set(authHeader())

    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
    expect(res.body.some((room: any) => room.id === createdRoomId)).toBe(true)
  })

  it('should exclude booked room from available list', async () => {
    await prisma.booking.create({
      data: {
        roomId: createdRoomId,
        customerId: createdCustomerId,
        date: '2026-08-30',
        startTime: '10:00',
        endTime: '12:00',
        guestCount: 2,
        notes: '',
      },
    })

    const res = await request(app)
      .get('/api/rooms/available')
      .query({ date: '2026-08-30', startTime: '10:00', endTime: '12:00', guestCount: 2 })
      .set(authHeader())

    expect(res.status).toBe(200)
    expect(res.body.some((room: any) => room.id === createdRoomId)).toBe(false)
  })
})
