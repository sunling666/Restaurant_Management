import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username || !password) return toast.error('请输入用户名和密码')
    setIsSubmitting(true)
    try { await login(username.trim(), password); toast.success('登录成功'); navigate('/dashboard') }
    catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || '登录失败，请检查用户名和密码'
      toast.error(msg)
    } finally { setIsSubmitting(false) }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-ocean-900 via-ocean-800 to-teal-700 p-4">
      <div className="w-full max-w-md glass-card p-6 sm:p-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-ocean-600 to-teal-500 text-white shadow-lg shadow-ocean-600/30 mb-3">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M5 6h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2z" /></svg>
          </div>
          <h1 className="text-2xl font-bold gradient-text">餐厅预订管理</h1>
          <p className="text-sm text-gray-500 mt-1">欢迎回来，请登录</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-username" className="block text-xs font-semibold text-gray-800 mb-1">用户名</label>
            <input id="login-username" type="text" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} className="input-field" placeholder="admin" />
          </div>
          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-gray-800 mb-1">密码</label>
            <input id="login-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field" placeholder="请输入密码" />
          </div>
          <button type="submit" disabled={isSubmitting} className="w-full btn-primary py-2.5">{isSubmitting ? '登录中...' : '登录'}</button>
        </form>
      </div>
    </div>
  )
}
