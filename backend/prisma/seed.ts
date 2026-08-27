import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const hashedPassword = await bcrypt.hash('1221', 10)

  await prisma.user.upsert({
    where: { username: 'admin' },
    update: {
      password: hashedPassword,
    },
    create: {
      username: 'admin',
      password: hashedPassword,
      name: '管理员',
      role: 'admin',
    },
  })

  const room1 = await prisma.room.upsert({
    where: { id: 'room-1' },
    update: {},
    create: {
      id: 'room-1',
      name: '牡丹厅',
      capacity: 10,
      description: '宽敞明亮，适合商务宴请',
      isAvailable: true,
    },
  })

  const room2 = await prisma.room.upsert({
    where: { id: 'room-2' },
    update: {},
    create: {
      id: 'room-2',
      name: '莲花厅',
      capacity: 8,
      description: '雅致私密，适合家庭聚会',
      isAvailable: true,
    },
  })

  const room3 = await prisma.room.upsert({
    where: { id: 'room-3' },
    update: {},
    create: {
      id: 'room-3',
      name: '金桂厅',
      capacity: 12,
      description: '豪华包间，可容纳多人聚餐',
      isAvailable: true,
    },
  })

  const customer1 = await prisma.customer.upsert({
    where: { id: 'customer-1' },
    update: {},
    create: {
      id: 'customer-1',
      name: '张三',
      email: 'zhangsan@example.com',
      phone: '13800138000',
    },
  })

  const customer2 = await prisma.customer.upsert({
    where: { id: 'customer-2' },
    update: {},
    create: {
      id: 'customer-2',
      name: '李四',
      email: 'lisi@example.com',
      phone: '13900139000',
    },
  })

  console.log('种子数据初始化完成！')
  console.log('默认登录账号：')
  console.log('  用户名：admin')
  console.log('  密码：1221')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })