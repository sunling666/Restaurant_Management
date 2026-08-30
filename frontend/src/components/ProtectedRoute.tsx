import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { ReactNode } from 'react'

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth()
  const loc = useLocation()
  if (isLoading) return <div className="flex items-center justify-center bg-white min-h-screen"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-ocean-600" /></div>
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  return <>{children}</>
}
