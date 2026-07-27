import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import type { Rol } from '../types'

export function RoleRoute({ allow }: { allow: Rol[] }) {
  const { profile, loading } = useAuth()

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-brand-bg text-brand-text">Cargando…</div>
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-bg px-4 text-center text-brand-text">
        <p>
          Tu cuenta todavía no tiene un perfil asignado. Pedile al administrador que te dé de alta en el
          sistema.
        </p>
      </div>
    )
  }

  if (!allow.includes(profile.rol)) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
