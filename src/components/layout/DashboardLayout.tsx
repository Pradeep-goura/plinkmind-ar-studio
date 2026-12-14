import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../../features/auth/useAuth'
import { Button } from '../ui/Button'
import { PlinkmindMark } from './PlinkmindMark'

const navItems = [
  { to: '/dashboard', label: 'My projects', end: true },
  { to: '/dashboard/assets', label: 'Asset library', end: false },
  { to: '/dashboard/team', label: 'Team & roles', end: false },
  { to: '/dashboard/settings', label: 'Settings', end: false },
  { to: '/dashboard/guide', label: 'Studio guide', end: false },
]

export function DashboardLayout() {
  const { user, signOut } = useAuth()
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="flex min-h-screen flex-col">
      <header className="nav-scrim sticky top-0 z-30 border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-3" aria-label="Plinkmind AR Studio home">
              <PlinkmindMark size={28} />
              <span className="font-display text-lg font-light text-white">Plinkmind</span>
            </Link>
            <span className="hidden rounded-full border border-[#dd8bf6]/30 bg-[#915cff]/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#dd8bf6] sm:inline">
              AR Studio
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden max-w-[240px] truncate font-mono text-xs text-[#b2b0b7] sm:inline">
              {user?.email}
            </span>
            <Button variant="outline" className="px-4 py-1.5 text-xs" onClick={() => void signOut()}>
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <div
        className={`mx-auto grid w-full max-w-7xl flex-1 gap-6 px-5 py-6 ${
          collapsed ? 'md:grid-cols-[72px_1fr]' : 'md:grid-cols-[224px_1fr]'
        }`}
      >
        <aside className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#060508]/90 p-3 backdrop-blur">
          <div>
            <div className="mb-3 hidden items-center justify-between px-2 md:flex">
              {!collapsed && <span className="text-eyebrow">Workspace</span>}
              <button
                type="button"
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                onClick={() => setCollapsed((c) => !c)}
                className="rounded-lg border border-white/12 px-2 py-1 font-mono text-xs text-[#b2b0b7] hover:border-[#dd8bf6] hover:text-white"
              >
                {collapsed ? '>' : '<'}
              </button>
            </div>
            <nav aria-label="Dashboard navigation" className="flex flex-wrap gap-1.5 md:flex-col">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  title={item.label}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                      isActive
                        ? 'btn-flash text-white'
                        : 'text-[#b2b0b7] hover:bg-white/[0.06] hover:text-white'
                    }`
                  }
                >
                  <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-80" />
                  {!collapsed && <span>{item.label}</span>}
                </NavLink>
              ))}
            </nav>
          </div>

          {!collapsed && (
            <div className="mt-6 hidden rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-[#b2b0b7] md:block">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#dd8bf6]">Active runtime</p>
              <p className="mt-1 leading-relaxed">
                WebXR, MindAR Photo/QR, 360°, Face Tracking &amp; 3D Configurator.
              </p>
            </div>
          )}
        </aside>

        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
