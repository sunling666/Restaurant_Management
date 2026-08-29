import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const rooms = await prisma.room.findMany()
  console.log('Current rooms count:', rooms.length)
  console.log('Current rooms:', JSON.stringify(rooms, null, 2))
  
  const users = await prisma.user.findMany()
  console.log('Current users count:', users.length)
  console.log('Current users:', JSON.stringify(users, null, 2))
  
  await prisma.$disconnect()
}

main()
