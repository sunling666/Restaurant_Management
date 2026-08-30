import { z } from 'zod'

// ------- auth -------
export const loginSchema = z.object({
  username: z.string().trim().min(1, '请输入用户名').max(64),
  password: z.string().min(1, '请输入密码').max(128),
})

// ------- common -------
const uuid = z.string().uuid()
const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '日期格式必须为 YYYY-MM-DD')
const timeStr = z.string().regex(/^\d{2}:\d{2}$/, '时间格式必须为 HH:MM')
const positiveInt = (min: number, message: string) => z.number({ invalid_type_error: message }).int(message).min(min, message)
const page = positiveInt(1, 'page 必须是正整数')
const pageSize = z.number({ invalid_type_error: 'pageSize 必须是正整数' }).int().min(1).max(100)

// ------- rooms -------
export const roomListQuerySchema = z.object({
  page: page.default(1),
  pageSize: pageSize.default(20),
})
export const roomAvailableQuerySchema = z.object({
  date: dateStr,
  startTime: timeStr,
  endTime: timeStr,
  guestCount: positiveInt(1, '人数必须是正整数').default(1),
})
export const createRoomSchema = z.object({
  name: z.string().trim().min(1).max(50),
  type: z.enum(['small', 'medium', 'large']).default('medium'),
  capacity: positiveInt(1, '容量必须是正整数').max(200),
  description: z.string().trim().max(500).nullable().optional(),
  isAvailable: z.boolean().optional().default(true),
})
export const updateRoomSchema = createRoomSchema.partial().refine((v) => Object.keys(v).length > 0, '至少提供一个字段')

// ------- customers -------
export const customerListQuerySchema = z.object({ page: page.default(1), pageSize: pageSize.default(20) })
export const customerSearchQuerySchema = z.object({ q: z.string().trim().min(1).max(64) })
const phoneRegex = /^1[3-9]\d{9}$/
export const createCustomerSchema = z.object({
  name: z.string().trim().min(1, '客户姓名不能为空').max(50),
  phone: z.string().trim().regex(phoneRegex, '请输入有效的11位手机号'),
  email: z.string().trim().email('邮箱格式不合法').max(255).nullable().optional().or(z.literal('').transform(() => null)),
  notes: z.string().trim().max(500).nullable().optional(),
})
export const updateCustomerSchema = createCustomerSchema.partial().omit({}).refine((v) => Object.keys(v).length > 0, '至少提供一个字段')

// ------- bookings -------
export const bookingStatus = z.enum(['pending', 'dining', 'completed', 'cancelled'])
export const bookingListQuerySchema = z.object({
  page: page.default(1),
  pageSize: pageSize.default(20),
  roomId: uuid.optional(),
  customerId: uuid.optional(),
  date: dateStr.optional(),
  status: bookingStatus.optional(),
  search: z.string().trim().max(64).optional(),
  sortBy: z.enum(['date', 'createdAt']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})
const baseCreateBooking = z.object({
  roomId: uuid,
  date: dateStr,
  startTime: timeStr,
  endTime: timeStr,
  guestCount: positiveInt(1, '人数必须是正整数').max(200),
  notes: z.string().trim().max(500).nullable().optional(),
  customerId: uuid.optional(),
  customerName: z.string().trim().min(1).max(50).optional(),
  customerPhone: z.string().trim().regex(phoneRegex, '请输入有效的11位手机号').optional(),
})
export const createBookingSchema = baseCreateBooking
  .refine((v) => v.customerId || (v.customerName && v.customerPhone), '请提供 customerId 或 customerName+customerPhone')
  .refine((v) => v.startTime < v.endTime, '开始时间必须早于结束时间')
export const updateBookingSchema = baseCreateBooking.extend({ status: bookingStatus.optional() })
  .refine((v) => v.customerId || (v.customerName && v.customerPhone), '请提供 customerId 或 customerName+customerPhone')
  .refine((v) => !v.startTime || !v.endTime || v.startTime < v.endTime, '开始时间必须早于结束时间')
