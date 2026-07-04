import { useEffect } from 'react'
import { Navigate, Outlet } from 'react-router-dom'

import { useAuthStore } from '@/store/auth'

/** Gate for authenticated routes: redirects to /login when no token is held. */
export function ProtectedRoute() {
  const accessToken = useAuthStore((s) => s.accessToken)
  const loadUser = useAuthStore((s) => s.loadUser)

  useEffect(() => {
    void loadUser()
  }, [loadUser])

  if (!accessToken) return <Navigate to="/login" replace />
  return <Outlet />
}
