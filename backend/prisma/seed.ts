import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const rounds = Number(process.env.BCRYPT_ROUNDS) || 12
  const adminRawPassword = process.env.ADMIN_INIT_PASSWORD || ''
  const isDefaultPwd = !adminRawPassword
  const hashedPassword = await bcrypt.hash(isDefaultPwd ? '1221' : adminRawPassword, rounds)

  if (isDefaultPwd && process.env.NODE_ENV === 'production') {
    console.warn('[SEED] 生产环境使用了默认初始密码 admin/1221，强烈建议设置 ADMIN_INIT_PASSWORD 环境变量后再播种。')
  }

  await prisma.user.upsert({
    where: { username: 'admin' },
    update: { password: hashedPassword },
    create: { username: 'admin', password: hashedPassword, name: '管理员', role: 'admin' },
  })

  await Promise.all([
    prisma.room.upsert({ where: { id: 'room-777' }, update: {}, create: { id: 'room-777', name: '777', type: 'small', capacity: 10, description: '精致小包，适合商务洽谈或温馨家庭聚餐', isAvailable: true } }),
    prisma.room.upsert({ where: { id: 'room-888' }, update: {}, create: { id: 'room-888', name: '888', type: 'medium', capacity: 12, description: '舒适中包，私密雅致，适合朋友小聚', isAvailable: true } }),
    prisma.room.upsert({ where: { id: 'room-999' }, update: {}, create: { id: 'room-999', name: '999', type: 'large', capacity: 15, description: '豪华大包，宽敞明亮，适合大型宴请或庆祝活动', isAvailable: true } }),
  ])

  await Promise.all([
    prisma.customer.upsert({ where: { id: 'customer-1' }, update: {}, create: { id: 'customer-1', name: '张三', email: 'zhangsan@example.com', phone: '13800138000' } }),
    prisma.customer.upsert({ where: { id: 'customer-2' }, update: {}, create: { id: 'customer-2', name: '李四', email: 'lisi@example.com', phone: '13900139000' } }),
  ])

  console.info('[SEED] 初始化数据写入完成。')
}

main()
  .then(async () => await prisma.$disconnect())
  .catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1) })
