import { Outlet, useLocation } from 'react-router-dom'
import Header from './Header'
import Sidebar from './Sidebar'
import { useState, useEffect } from 'react'

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const loc = useLocation()
  useEffect(() => { setMobileOpen(false) }, [loc.pathname])
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Header onToggleMobile={() => setMobileOpen((v) => !v)} />
        <main className="flex-1 overflow-y-auto px-3 sm:px-4 lg:px-6 py-4 lg:py-6 bg-gradient-to-br from-slate-50 via-white to-ocean-50">
          <div className="mx-auto max-w-[1400px]"><Outlet /></div>
        </main>
      </div>
    </div>
  )
}
