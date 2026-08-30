import { z } from 'zod'

// --------- 通用 ---------
const uuidOrEmpty = z.string().uuid().or(z.literal(''))
const uuid = z.string().uuid()
const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '日期格式必须是 YYYY-MM-DD')
const timeStr = z.string().regex(/^\d{2}:\d{2}$/, '时间格式必须是 HH:MM')
const phoneRegex = /^(1[3-9]\d{9}|\d{7,15}|\+?\d{7,20})$/i
const pageNum = z.coerce.number().int().min(1).max(1000).default(1)
const pageSizeNum = z.coerce.number().int().min(1).max(500).default(10)
const searchStr = z.string().max(64, '搜索关键字不超过 64 字符').default('')
const sortOrder = z.enum(['asc', 'desc']).default('desc')

export const loginSchema = z.object({
  username: z.string().trim().min(1, '用户名不能为空').max(64, '用户名不超过 64 字符'),
  password: z.string().min(1, '密码不能为空').max(128, '密码不超过 128 字符'),
})

// --------- Customer ---------
export const createCustomerSchema = z.object({
  name: z.string().trim().min(1, '姓名不能为空').max(32, '姓名不超过 32 字符'),
  phone: z.string().trim().min(3).max(20).regex(phoneRegex, '手机号格式不正确'),
  email: z.string().trim().email('邮箱格式不正确').max(128).or(z.literal('')).nullish(),
  notes: z.string().max(500, '备注不超过 500 字符').or(z.literal('')).nullish(),
})
export const updateCustomerSchema = createCustomerSchema

// --------- Room ---------
export const createRoomSchema = z.object({
  name: z.string().trim().min(1, '包间名不能为空').max(32, '包间名不超过 32 字符'),
  type: z.enum(['small', 'medium', 'large']).default('medium'),
  capacity: z.coerce.number().int().min(1, '容量最小 1 人').max(200, '容量最大 200 人'),
  description: z.string().max(500, '描述不超过 500 字符').or(z.literal('')).nullish(),
  isAvailable: z.boolean().default(true),
})
export const updateRoomSchema = z.object({
  name: z.string().trim().min(1).max(32).optional(),
  type: z.enum(['small', 'medium', 'large']).optional(),
  capacity: z.coerce.number().int().min(1).max(200).optional(),
  description: z.string().max(500).or(z.literal('')).nullish(),
  isAvailable: z.boolean().optional(),
})

export const roomListQuerySchema = z.object({
  page: pageNum,
  pageSize: pageSizeNum,
  search: searchStr,
  isAvailable: z.enum(['true', 'false']).optional(),
  sortOrder,
})

export const availableRoomsQuerySchema = z.object({
  date: dateStr,
  startTime: timeStr,
  endTime: timeStr,
  guestCount: z.coerce.number().int().min(1).max(200).optional(),
  bookingIdToExclude: uuidOrEmpty.optional(),
}).superRefine((data, ctx) => {
  if (data.startTime >= data.endTime) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: '结束时间必须晚于开始时间', path: ['endTime'] })
  }
})

// --------- Booking ---------
export const bookingListQuerySchema = z.object({
  page: pageNum,
  pageSize: pageSizeNum,
  search: searchStr,
  roomId: uuidOrEmpty.optional(),
  customerId: uuidOrEmpty.optional(),
  status: z.enum(['pending', 'dining', 'completed', 'cancelled']).or(z.literal('')).optional(),
  date: dateStr.or(z.literal('')).optional(),
  sortBy: z.enum(['date', 'createdAt']).default('createdAt'),
  sortOrder,
})

const baseBookingSchema = z.object({
  roomId: uuid,
  customerId: uuid.optional(),
  date: dateStr,
  startTime: timeStr,
  endTime: timeStr,
  guestCount: z.coerce.number().int().min(1, '用餐人数最少 1 人').max(200, '用餐人数最多 200 人'),
  notes: z.string().max(500, '备注不超过 500 字符').or(z.literal('')).nullish(),
  customerName: z.string().trim().min(1).max(32).optional(),
  customerPhone: z.string().trim().min(3).max(20).regex(phoneRegex, '客户手机号格式不正确').optional(),
  customerEmail: z.string().trim().email().max(128).or(z.literal('')).nullish(),
})

export const createBookingSchema = baseBookingSchema.superRefine((data, ctx) => {
  if (!data.customerId && !(data.customerName && data.customerPhone)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: '请选择客户或填写客户姓名和手机号',
      path: ['customerId'],
    })
  }
  if (data.startTime >= data.endTime) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: '结束时间必须晚于开始时间',
      path: ['endTime'],
    })
  }
})

export const updateBookingSchema = z
  .object({
    status: z.enum(['pending', 'dining', 'completed', 'cancelled']).optional(),
  })
  .and(createBookingSchema)

// 辅助函数：把一个对象按指定 Zod schema 做 safeParse，返回 400 用的错误信息
export function safeParse<T extends z.ZodTypeAny>(schema: T, data: unknown) {
  return schema.safeParse(data)
}
