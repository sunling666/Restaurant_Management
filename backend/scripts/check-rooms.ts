import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const rooms = await prisma.room.findMany()
  console.log('Rooms:', JSON.stringify(rooms, null, 2))
  await prisma.$disconnect()
}

main()
