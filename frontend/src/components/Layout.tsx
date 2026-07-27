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

  return (
    <div className="min-h-screen bg-brand-bg text-brand-text">
      <header className="flex items-center justify-between border-b border-brand-border px-6 py-4">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="text-lg font-semibold">Trajes Polaca</span>
        </div>

        <nav className="flex items-center gap-4">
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

        <div className="flex items-center gap-3">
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
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  )
}
