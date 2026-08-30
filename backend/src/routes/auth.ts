import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { PrismaClient } from '@prisma/client'
import { AuthRequest, authMiddleware, getJwtSecretOrThrow } from '../middleware/auth'
import { Router } from 'express'
import { loginSchema } from '../validation'

const router = Router()
const prisma = new PrismaClient()
const UNAUTHORIZED_MSG = '用户名或密码错误'
const BCRYPT_ROUNDS = Number(process.env.BCRYPT_ROUNDS) || 12
const TOKEN_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '2h'
function getJwtSecret(): string { return getJwtSecretOrThrow() }

let bootChecked = false
function bootSanityCheck() {
  if (bootChecked) return
  bootChecked = true
  getJwtSecret()
  if (process.env.NODE_ENV === 'production') {
    console.warn('[BOOT] 生产环境请确认已修改管理员初始密码，并确保 .env 不提交到代码仓库')
  }
}

router.post('/login', async (req, res, next) => {
  try {
    bootSanityCheck()
    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({ message: '请输入正确的用户名和密码', details: parsed.error.flatten() })
    }
    const { username, password } = parsed.data

    const user = await prisma.user.findUnique({
      where: { username },
      select: { id: true, username: true, name: true, role: true, password: true },
    })

    const dummyHash = '$2a$12$xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'
    const actualHash = user?.password ?? dummyHash
    const ok = await bcrypt.compare(password, actualHash)

    if (!user || !ok) return res.status(401).json({ message: UNAUTHORIZED_MSG })

    const token = jwt.sign(
      { id: user.id, username: user.username, name: user.name, role: user.role },
      getJwtSecret(),
      {
        algorithm: 'HS256',
        expiresIn: TOKEN_EXPIRES_IN as any,
        issuer: process.env.JWT_ISSUER || 'rms-backend',
        audience: process.env.JWT_AUDIENCE || 'rms-frontend',
      }
    )

    res.json({
      token,
      expiresIn: typeof TOKEN_EXPIRES_IN === 'string' ? TOKEN_EXPIRES_IN : undefined,
      user: { id: user.id, username: user.username, name: user.name, role: user.role },
    })
  } catch (error) { next(error) }
})

router.get('/me', authMiddleware, (req: AuthRequest, res, next) => {
  try {
    if (!req.user) return res.status(401).json({ message: '未授权访问' })
    const { id, username, name, role } = req.user
    res.json({ id, username, name, role })
  } catch (e) { next(e) }
})

export default router
export { BCRYPT_ROUNDS, TOKEN_EXPIRES_IN }
