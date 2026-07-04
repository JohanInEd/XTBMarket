import { useNavigate, Outlet } from 'react-router-dom'

import { useAuthStore } from '@/store/auth'
import { Sidebar } from './Sidebar'

export function AppShell() {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-surface px-4">
          <input
            type="search"
            placeholder="Search symbol (e.g. AAPL.US, CSPX.UK)…"
            className="w-80 max-w-full rounded-md border border-border bg-bg px-3 py-1.5 text-sm text-text placeholder:text-muted focus:border-primary focus:outline-none"
          />

          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted sm:inline">
              {user?.email ?? '—'}
            </span>
            <button
              onClick={handleLogout}
              className="rounded-md border border-border px-3 py-1.5 text-sm text-muted transition-colors hover:border-sell hover:text-sell"
            >
              Log out
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-4">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
