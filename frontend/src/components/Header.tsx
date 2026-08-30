import { Menu, LogOut, UserCircle } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
import { useState } from 'react'

export default function Header({ onToggleMobile }: { onToggleMobile: () => void }) {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  return (
    <header className="h-16 border-b border-ocean-100/70 bg-white/80 backdrop-blur flex items-center justify-between px-3 sm:px-4 lg:px-6">
      <button onClick={onToggleMobile} className="p-2 rounded-md lg:hidden text-gray-600 hover:bg-gray-100"><Menu className="w-5 h-5" /></button>
      <div className="hidden lg:block" />
      <div className="relative">
        <button onClick={() => setOpen((v) => !v)} className="inline-flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-gray-100 transition-colors">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-ocean-600 to-teal-500 text-white inline-flex items-center justify-center shadow-sm">
            <UserCircle className="w-5 h-5" />
          </div>
          <span className="hidden sm:inline text-sm font-medium text-gray-700">{user?.name || user?.username}</span>
        </button>
        {open && (
          <div className="absolute right-0 mt-2 w-48 rounded-xl bg-white border border-gray-200 shadow-lg z-50">
            <button onClick={() => { setOpen(false); logout(); nav('/login') }} className="w-full text-left flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-ocean-50 transition-colors">
              <LogOut className="w-4 h-4" />退出登录
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
