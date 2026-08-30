import { NavLink, useLocation } from 'react-router-dom'
import { LayoutDashboard, CalendarCheck, DoorOpen, Users, X } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

const navItems = [
  { to: '/dashboard', label: '总览看板', icon: LayoutDashboard },
  { to: '/bookings', label: '预订管理', icon: CalendarCheck },
  { to: '/rooms', label: '包间管理', icon: DoorOpen },
  { to: '/customers', label: '客户管理', icon: Users },
]

export default function Sidebar({ mobileOpen, onCloseMobile }: { mobileOpen: boolean; onCloseMobile: () => void }) {
  const loc = useLocation()
  const { user } = useAuth()
  const cls = (active: boolean) => `inline-flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${active ? 'bg-gradient-to-br from-ocean-600 to-ocean-500 text-white shadow-md shadow-ocean-600/20' : 'text-gray-600 hover:bg-ocean-50 hover:text-ocean-700'}`
  return (
    <>
      {mobileOpen && <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={onCloseMobile} />}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 lg:static lg:translate-x-0 border-r border-ocean-100/70 bg-white/80 backdrop-blur flex flex-col ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="h-16 flex items-center justify-between px-4 border-b border-ocean-100/70">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-ocean-700 via-ocean-600 to-teal-500 text-white inline-flex items-center justify-center shadow-md shadow-ocean-600/30">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M5 6h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2z" /></svg>
            </div>
            <div>
              <div className="text-base font-bold gradient-text leading-tight">餐厅预订</div>
              <div className="text-[11px] text-gray-500">Restaurant Management</div>
            </div>
          </div>
          <button onClick={onCloseMobile} className="lg:hidden p-1 rounded-md hover:bg-gray-100 text-gray-500"><X className="w-5 h-5" /></button>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((n) => (
            <NavLink key={n.to} to={n.to} onClick={onCloseMobile} className={({ isActive }) => cls(isActive || loc.pathname === n.to)}>
              <n.icon className="w-5 h-5 shrink-0" /><span className="truncate">{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-ocean-100/70 text-xs text-gray-500">
          <div className="truncate">{user?.role === 'admin' ? '管理员' : '员工'}：{user?.name || user?.username}</div>
        </div>
      </aside>
    </>
  )
}
