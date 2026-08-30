import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import api from '../services/api'
import jwt_decode from 'jwt-decode'

interface User { id: string; username: string; name: string; role: string }
interface AuthContextType {
  user: User | null
  token: string | null
  login: (username: string, password: string) => Promise<void>
  logout: () => void
  isLoading: boolean
}
const AuthContext = createContext<AuthContextType | undefined>(undefined)

function isTokenValid(token: string | null): boolean {
  if (!token) return false
  try {
    const payload: any = jwt_decode(token)
    if (!payload || typeof payload.exp !== 'number') return false
    return payload.exp * 1000 > Date.now() + 5000
  } catch { return false }
}

function wipeStorage() {
  try { localStorage.removeItem('token'); localStorage.removeItem('user') } catch {}
  delete (api.defaults.headers.common as any)['Authorization']
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'))
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('token')
      if (!isTokenValid(storedToken)) { wipeStorage(); setToken(null); setIsLoading(false); return }
      try {
        ;(api.defaults.headers.common as any)['Authorization'] = `Bearer ${storedToken}`
        const response = await api.get('/auth/me')
        setUser(response.data); setToken(storedToken)
      } catch { wipeStorage(); setToken(null) }
      finally { setIsLoading(false) }
    }
    initAuth()

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'token' && !e.newValue) {
        wipeStorage(); setUser(null); setToken(null)
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') window.location.href = '/login'
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const login = async (username: string, password: string) => {
    const response = await api.post('/auth/login', { username, password })
    const { token: newToken, user: userData, expiresIn } = response.data
    if (!isTokenValid(newToken)) throw new Error('登录令牌无效，请重试')
    localStorage.setItem('token', newToken)
    try { if (userData) localStorage.setItem('user', JSON.stringify({ id: userData.id, name: userData.name })) } catch {}
    ;(api.defaults.headers.common as any)['Authorization'] = `Bearer ${newToken}`
    setToken(newToken); setUser(userData)
    if (expiresIn && typeof expiresIn === 'string') {
      const [, num, unit] = /^(\d+)([smhd])$/.exec(expiresIn) || ([] as any)
      const n = Number(num || 0)
      const multiplier = unit === 's' ? 1000 : unit === 'm' ? 60 * 1000 : unit === 'h' ? 3600 * 1000 : unit === 'd' ? 86400 * 1000 : 0
      if (n > 0 && multiplier > 0) {
        const logoutAfter = Math.max(n * multiplier - 30 * 1000, 1000)
        window.setTimeout(() => { wipeStorage(); window.location.href = '/login' }, logoutAfter)
      }
    }
  }

  const logout = () => { wipeStorage(); setToken(null); setUser(null) }

  return <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (ctx === undefined) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
