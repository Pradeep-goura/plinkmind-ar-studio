import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../../features/auth/useAuth'
import { SIGNUPS_OPEN } from '../../lib/config'
import { Button, ButtonLink } from '../ui/Button'
import { PlinkmindMark } from './PlinkmindMark'

function navClass({ isActive }: { isActive: boolean }) {
  return `nav-frame ${isActive ? 'text-white' : ''}`
}

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const { user, signOut } = useAuth()

  const links = [
    { to: '/', label: 'Home', end: true },
    { to: '/features', label: 'Features', end: false },
    ...(user ? [{ to: '/dashboard', label: 'Dashboard', end: false }] : []),
  ]

  return (
    <header className="nav-scrim sticky top-0 z-40 w-full border-b border-white/[0.08]">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-3.5">
        <Link to="/" className="group flex items-center gap-3" aria-label="Plinkmind AR Studio home">
          <PlinkmindMark size={30} />
          <div className="flex items-baseline gap-2">
            <span className="font-display text-lg font-light tracking-tight text-white transition-all group-hover:drop-shadow-[0_0_14px_rgba(233,62,234,0.85)]">
              Plinkmind
            </span>
            <span className="hidden font-mono text-[11px] uppercase tracking-[0.18em] text-[#b2b0b7] sm:inline">
              AR Studio
            </span>
          </div>
        </Link>

        <button
          type="button"
          className="inline-flex h-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] px-4 font-mono text-xs uppercase tracking-wider text-white md:hidden"
          aria-expanded={open}
          aria-controls="main-nav"
          onClick={() => setOpen(!open)}
        >
          {open ? 'Close' : 'Menu'}
        </button>

        <nav
          id="main-nav"
          aria-label="Main navigation"
          className={`${open ? 'flex' : 'hidden'} w-full flex-col gap-3 pt-2 md:flex md:w-auto md:flex-row md:items-center md:gap-4 md:pt-0`}
        >
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={navClass}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </NavLink>
          ))}
          {user ? (
            <div className="flex items-center gap-3 md:pl-2">
              <ButtonLink to="/dashboard" onClick={() => setOpen(false)}>
                Open Studio -&gt;
              </ButtonLink>
              <Button
                variant="outline"
                onClick={() => {
                  setOpen(false)
                  void signOut()
                }}
              >
                Sign out
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3 md:pl-2">
              <NavLink to="/sign-in" className={navClass} onClick={() => setOpen(false)}>
                Sign in
              </NavLink>
              {SIGNUPS_OPEN ? (
                <ButtonLink to="/register" onClick={() => setOpen(false)}>
                  Start creating -&gt;
                </ButtonLink>
              ) : (
                <ButtonLink to="/sign-in" onClick={() => setOpen(false)}>
                  Launch Studio -&gt;
                </ButtonLink>
              )}
            </div>
          )}
        </nav>
      </div>
    </header>
  )
}
