import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'
import { useAuth } from '../context/AuthContext'

interface NavItem {
  to: string
  label: string
  end?: boolean
}

const adminNav: NavItem[] = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/trajes', label: 'Trajes' },
  { to: '/eventos', label: 'Eventos' },
  { to: '/historial', label: 'Historial' },
]

const bailarinNav: NavItem[] = [
  { to: '/retirar', label: 'Retirar traje' },
  { to: '/mi-historial', label: 'Mi historial' },
]

export function Layout() {
  const { profile, signOut } = useAuth()
  const navItems = profile?.rol === 'admin' ? adminNav : bailarinNav
  const [menuAbierto, setMenuAbierto] = useState(false)

  return (
    <div className="min-h-screen bg-brand-bg text-brand-text">
      <header className="border-b border-brand-border px-4 py-4 sm:px-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="text-lg font-semibold">Trajes Polaca</span>
          </div>

          <nav className="hidden items-center gap-4 sm:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `text-sm font-medium transition ${
                    isActive ? 'text-brand-primary' : 'text-brand-text-muted hover:text-brand-text'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 sm:flex">
            {profile && <span className="text-sm text-brand-text-muted">{profile.nombre}</span>}
            <ThemeToggle />
            <button
              type="button"
              onClick={signOut}
              className="rounded-full bg-brand-primary px-4 py-2 text-sm font-medium text-brand-primary-contrast transition hover:bg-brand-primary-hover"
            >
              Salir
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMenuAbierto((v) => !v)}
            aria-label="Abrir menú"
            aria-expanded={menuAbierto}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-brand-border text-xl sm:hidden"
          >
            {menuAbierto ? '✕' : '☰'}
          </button>
        </div>

        {menuAbierto && (
          <div className="mt-4 flex flex-col gap-4 sm:hidden">
            <nav className="flex flex-col gap-3">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMenuAbierto(false)}
                  className={({ isActive }) =>
                    `text-base font-medium transition ${
                      isActive ? 'text-brand-primary' : 'text-brand-text-muted hover:text-brand-text'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center justify-between border-t border-brand-border pt-4">
              {profile && <span className="text-sm text-brand-text-muted">{profile.nombre}</span>}
              <ThemeToggle />
            </div>

            <button
              type="button"
              onClick={signOut}
              className="w-full rounded-full bg-brand-primary py-2 text-sm font-medium text-brand-primary-contrast transition hover:bg-brand-primary-hover"
            >
              Salir
            </button>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}
