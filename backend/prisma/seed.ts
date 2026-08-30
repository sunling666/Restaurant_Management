import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  // 读取环境变量的 BCRYPT_ROUNDS（和运行期一致），生产建议 12+
  const rounds = Number(process.env.BCRYPT_ROUNDS) || 12
  const adminRawPassword = process.env.ADMIN_INIT_PASSWORD || process.env.npm_config_admin_init_password || ''
  const isDefaultPwd = !adminRawPassword
  const hashedPassword = await bcrypt.hash(
    isDefaultPwd ? '1221' : adminRawPassword,
    rounds,
  )

  if (isDefaultPwd && process.env.NODE_ENV === 'production') {
    console.warn(
      '[SEED] 生产环境使用了默认初始密码 admin/1221，强烈建议设置 ADMIN_INIT_PASSWORD 环境变量后再播种。',
    )
  }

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
    where: { id: 'room-777' },
    update: {},
    create: {
      id: 'room-777',
      name: '777',
      type: 'small',
      capacity: 10,
      description: '精致小包，适合商务洽谈或温馨家庭聚餐',
      isAvailable: true,
    },
  })

  const room2 = await prisma.room.upsert({
    where: { id: 'room-888' },
    update: {},
    create: {
      id: 'room-888',
      name: '888',
      type: 'medium',
      capacity: 12,
      description: '舒适中包，私密雅致，适合朋友小聚',
      isAvailable: true,
    },
  })

  const room3 = await prisma.room.upsert({
    where: { id: 'room-999' },
    update: {},
    create: {
      id: 'room-999',
      name: '999',
      type: 'large',
      capacity: 15,
      description: '豪华大包，宽敞明亮，适合大型宴请或庆祝活动',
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

  await prisma.booking.deleteMany({
    where: {
      OR: [
        { roomId: 'room-777', date: '2026-09-01', startTime: '18:00' },
        { roomId: 'room-888', date: '2026-09-01', startTime: '19:00' },
        { roomId: 'room-999', date: '2026-08-29', startTime: '17:30' },
        { roomId: 'room-777', date: '2026-08-28', startTime: '12:00' },
        { roomId: 'room-888', date: '2026-08-27', startTime: '18:00' },
      ],
    },
  })

  await prisma.booking.create({
    data: {
      roomId: 'room-777',
      customerId: 'customer-1',
      date: '2026-09-01',
      startTime: '18:00',
      endTime: '20:00',
      guestCount: 4,
      status: 'pending',
      notes: '生日聚餐，预留靠窗位置',
    },
  })

  await prisma.booking.create({
    data: {
      roomId: 'room-888',
      customerId: 'customer-2',
      date: '2026-09-01',
      startTime: '19:00',
      endTime: '21:00',
      guestCount: 8,
      status: 'pending',
      notes: '商务宴请',
    },
  })

  await prisma.booking.create({
    data: {
      roomId: 'room-999',
      customerId: 'customer-1',
      date: '2026-08-29',
      startTime: '17:30',
      endTime: '19:30',
      guestCount: 10,
      status: 'dining',
      notes: '家庭聚会',
    },
  })

  await prisma.booking.create({
    data: {
      roomId: 'room-777',
      customerId: 'customer-2',
      date: '2026-08-28',
      startTime: '12:00',
      endTime: '14:00',
      guestCount: 4,
      status: 'completed',
      notes: '已用餐',
    },
  })

  await prisma.booking.create({
    data: {
      roomId: 'room-888',
      customerId: 'customer-1',
      date: '2026-08-27',
      startTime: '18:00',
      endTime: '20:00',
      guestCount: 6,
      status: 'cancelled',
      notes: '客户临时取消',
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
