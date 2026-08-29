import request from 'supertest'
import jwt from 'jsonwebtoken'
import { PrismaClient } from '@prisma/client'
import app from '../index'

const prisma = new PrismaClient()

const generateToken = (user = { id: 'test-user-id', username: 'testuser', name: 'Test User', role: 'admin' }) => {
  return jwt.sign(user, process.env.JWT_SECRET || 'test-secret', { expiresIn: '1h' })
}

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-secret'
  process.env.NODE_ENV = 'test'
})

afterAll(async () => {
  await prisma.room.deleteMany()
  await prisma.$disconnect()
})

describe('Rooms API', () => {
  const authHeader = () => ({ Authorization: `Bearer ${generateToken()}` })

  beforeEach(async () => {
    await prisma.room.deleteMany()
  })

  describe('GET /api/rooms', () => {
    it('should return empty array when no rooms exist', async () => {
      const response = await request(app)
        .get('/api/rooms')
        .set(authHeader())

      expect(response.status).toBe(200)
      expect(response.body.data).toEqual([])
    })

    it('should return list of rooms', async () => {
      await prisma.room.create({
        data: {
          name: 'Room A',
          type: 'small',
          capacity: 4,
          description: 'Small room',
          isAvailable: true,
        },
      })

      const response = await request(app)
        .get('/api/rooms')
        .set(authHeader())

      expect(response.status).toBe(200)
      expect(response.body.data).toHaveLength(1)
      expect(response.body.data[0].name).toBe('Room A')
      expect(response.body.data[0].type).toBe('small')
    })

    it('should return 401 without auth token', async () => {
      const response = await request(app)
        .get('/api/rooms')

      expect(response.status).toBe(401)
    })
  })

  describe('POST /api/rooms', () => {
    it('should create a room with valid data', async () => {
      const response = await request(app)
        .post('/api/rooms')
        .set(authHeader())
        .send({
          name: 'VIP Room',
          type: 'large',
          capacity: 20,
          description: 'Large VIP room',
          isAvailable: true,
        })

      expect(response.status).toBe(201)
      expect(response.body.name).toBe('VIP Room')
      expect(response.body.type).toBe('large')
      expect(response.body.capacity).toBe(20)
    })

    it('should reject duplicate room name', async () => {
      await prisma.room.create({
        data: {
          name: 'Existing Room',
          type: 'medium',
          capacity: 10,
          description: 'Existing',
          isAvailable: true,
        },
      })

      const response = await request(app)
        .post('/api/rooms')
        .set(authHeader())
        .send({
          name: 'Existing Room',
          type: 'medium',
          capacity: 10,
        })

      expect(response.status).toBe(409)
      expect(response.body.message).toBe('包间名称已存在')
    })

    it('should reject missing required fields', async () => {
      const response = await request(app)
        .post('/api/rooms')
        .set(authHeader())
        .send({
          name: 'Test Room',
        })

      expect(response.status).toBe(400)
      expect(response.body.message).toBe('包间名称、类型和容量为必填项')
    })
  })

  describe('PUT /api/rooms/:id', () => {
    it('should update a room', async () => {
      const room = await prisma.room.create({
        data: {
          name: 'Old Name',
          type: 'small',
          capacity: 4,
          description: 'Old',
          isAvailable: true,
        },
      })

      const response = await request(app)
        .put(`/api/rooms/${room.id}`)
        .set(authHeader())
        .send({
          name: 'New Name',
          type: 'medium',
          capacity: 8,
          description: 'Updated',
          isAvailable: false,
        })

      expect(response.status).toBe(200)
      expect(response.body.name).toBe('New Name')
      expect(response.body.type).toBe('medium')
      expect(response.body.capacity).toBe(8)
    })

    it('should reject duplicate name on update', async () => {
      const room1 = await prisma.room.create({
        data: {
          name: 'Room 1',
          type: 'small',
          capacity: 4,
          description: 'Room 1',
          isAvailable: true,
        },
      })

      const room2 = await prisma.room.create({
        data: {
          name: 'Room 2',
          type: 'medium',
          capacity: 8,
          description: 'Room 2',
          isAvailable: true,
        },
      })

      const response = await request(app)
        .put(`/api/rooms/${room2.id}`)
        .set(authHeader())
        .send({
          name: 'Room 1',
          type: 'medium',
          capacity: 8,
        })

      expect(response.status).toBe(409)
    })
  })

  describe('DELETE /api/rooms/:id', () => {
    it('should delete a room', async () => {
      const room = await prisma.room.create({
        data: {
          name: 'To Delete',
          type: 'small',
          capacity: 4,
          description: 'Delete me',
          isAvailable: true,
        },
      })

      const response = await request(app)
        .delete(`/api/rooms/${room.id}`)
        .set(authHeader())

      expect(response.status).toBe(204)

      const deleted = await prisma.room.findUnique({ where: { id: room.id } })
      expect(deleted).toBeNull()
    })
  })
})