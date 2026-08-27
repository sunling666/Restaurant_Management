import { Menu } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

interface HeaderProps {
  onMenuClick: () => void
}

export default function Header({ onMenuClick }: HeaderProps) {
  const { user } = useAuth()

  return (
    <header className="glass-nav sticky top-0 z-30">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-14 lg:h-16">
          <div className="flex items-center">
            <button
              onClick={onMenuClick}
              className="lg:hidden mr-3 text-gray-700 hover:text-ocean-600 transition-colors p-1 -ml-1"
            >
              <Menu className="w-6 h-6" />
            </button>
            <h2 className="text-base lg:text-xl font-semibold gradient-text truncate">
            </h2>
          </div>
          <div className="hidden sm:flex items-center text-sm text-gray-600">
            {new Date().toLocaleDateString('zh-CN', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric',
              weekday: 'long'
            })}
          </div>
        </div>
      </div>
    </header>
  )
}