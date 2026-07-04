import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'

interface NavItem {
  to: string
  label: string
  icon: ReactNode
}

// Minimal inline stroke icons to avoid an icon dependency in Phase 0.
const icon = (path: ReactNode): ReactNode => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-4.5 w-4.5"
    aria-hidden
  >
    {path}
  </svg>
)

const NAV: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: icon(<><rect x="3" y="3" width="7" height="9" /><rect x="14" y="3" width="7" height="5" /><rect x="14" y="12" width="7" height="9" /><rect x="3" y="16" width="7" height="5" /></>) },
  { to: '/screener', label: 'Screener', icon: icon(<><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></>) },
  { to: '/portfolio', label: 'Portfolio', icon: icon(<><path d="M3 3v18h18" /><path d="m19 9-5 5-4-4-3 3" /></>) },
  { to: '/recommendations', label: 'Signals', icon: icon(<><path d="M12 2v4" /><path d="m6.4 6.4 2.8 2.8" /><circle cx="12" cy="14" r="6" /></>) },
  { to: '/alerts', label: 'Alerts', icon: icon(<><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></>) },
  { to: '/chat', label: 'AI Assistant', icon: icon(<><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></>) },
  { to: '/settings', label: 'Settings', icon: icon(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-2.82 1.17V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15H4.5a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 6 9.4l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 12 3.5V3a2 2 0 0 1 4 0v.09" /></>) },
]

export function Sidebar() {
  return (
    <aside className="flex w-56 flex-col border-r border-border bg-surface">
      <div className="flex h-14 items-center gap-2 border-b border-border px-4">
        <span className="flex h-7 w-7 items-center justify-center rounded bg-primary text-sm font-bold text-white">
          A
        </span>
        <div className="leading-tight">
          <div className="text-sm font-semibold">Advisor</div>
          <div className="text-[10px] uppercase tracking-wider text-muted">
            XTB Stocks &amp; ETFs
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 p-2">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                isActive
                  ? 'bg-primary/10 text-white'
                  : 'text-muted hover:bg-surface-2 hover:text-text'
              }`
            }
          >
            {item.icon}
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-border p-3 text-[10px] leading-relaxed text-muted">
        Decision support only. Not investment advice.
      </div>
    </aside>
  )
}
