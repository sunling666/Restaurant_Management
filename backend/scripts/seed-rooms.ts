import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  try {
    console.log('Creating room 777...')
    const room1 = await prisma.room.create({
      data: {
        id: 'room-777',
        name: '777',
        type: 'small',
        capacity: 10,
        description: '精致小包，适合商务洽谈或温馨家庭聚餐',
        isAvailable: true,
      },
    })
    console.log('Room 777 created:', room1)

    console.log('Creating room 888...')
    const room2 = await prisma.room.create({
      data: {
        id: 'room-888',
        name: '888',
        type: 'medium',
        capacity: 12,
        description: '舒适中包，私密雅致，适合朋友小聚',
        isAvailable: true,
      },
    })
    console.log('Room 888 created:', room2)

    console.log('Creating room 999...')
    const room3 = await prisma.room.create({
      data: {
        id: 'room-999',
        name: '999',
        type: 'large',
        capacity: 15,
        description: '豪华大包，宽敞明亮，适合大型宴请或庆祝活动',
        isAvailable: true,
      },
    })
    console.log('Room 999 created:', room3)

    const rooms = await prisma.room.findMany()
    console.log('Total rooms:', rooms.length)
    console.log('Rooms:', JSON.stringify(rooms, null, 2))
  } catch (error) {
    console.error('Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

main()
