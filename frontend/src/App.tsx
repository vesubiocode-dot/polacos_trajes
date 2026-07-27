import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { RoleRoute } from './components/RoleRoute'
import { AuthProvider, useAuth } from './context/AuthContext'
import { GeneroProvider } from './context/GeneroContext'
import { ThemeProvider } from './context/ThemeContext'
import { DashboardPage } from './pages/DashboardPage'
import { EventosPage } from './pages/EventosPage'
import { HistorialAdminPage } from './pages/HistorialAdminPage'
import { LoginPage } from './pages/LoginPage'
import { MiHistorialPage } from './pages/MiHistorialPage'
import { RetirarDetallePage } from './pages/RetirarDetallePage'
import { RetirarTrajesPage } from './pages/RetirarTrajesPage'
import { TrajeFormPage } from './pages/TrajeFormPage'
import { TrajesPage } from './pages/TrajesPage'

function HomeRoute() {
  const { profile } = useAuth()
  if (profile?.rol === 'bailarin') return <Navigate to="/retirar" replace />
  return <DashboardPage />
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <GeneroProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route path="/" element={<HomeRoute />} />

                <Route element={<RoleRoute allow={['admin']} />}>
                  <Route path="/trajes" element={<TrajesPage />} />
                  <Route path="/trajes/nuevo" element={<TrajeFormPage />} />
                  <Route path="/trajes/:id" element={<TrajeFormPage />} />
                  <Route path="/eventos" element={<EventosPage />} />
                  <Route path="/historial" element={<HistorialAdminPage />} />
                </Route>

                <Route element={<RoleRoute allow={['bailarin']} />}>
                  <Route path="/retirar" element={<RetirarTrajesPage />} />
                  <Route path="/retirar/:id" element={<RetirarDetallePage />} />
                  <Route path="/mi-historial" element={<MiHistorialPage />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </GeneroProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
