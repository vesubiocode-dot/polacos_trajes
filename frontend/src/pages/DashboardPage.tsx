import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

interface Stats {
  totalTrajes: number
  totalRetirosActivos: number
  totalStockDisponible: number
}

interface ProximoEvento {
  nombre: string
  fecha: string
}

export function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [proximoEvento, setProximoEvento] = useState<ProximoEvento | null>(null)

  useEffect(() => {
    async function loadStats() {
      const hoy = hoyLocalISO()

      const [{ count: totalTrajes }, { count: totalRetirosActivos }, { data: talles }, { data: eventos }] =
        await Promise.all([
          supabase.from('trajes').select('*', { count: 'exact', head: true }),
          supabase.from('retiros').select('*', { count: 'exact', head: true }).eq('estado', 'retirado'),
          supabase.from('parte_talles').select('stock_disponible'),
          supabase
            .from('eventos')
            .select('nombre, fecha')
            .gte('fecha', hoy)
            .order('fecha', { ascending: true })
            .limit(1),
        ])

      const totalStockDisponible = (talles ?? []).reduce((acc, t) => acc + (t.stock_disponible ?? 0), 0)

      setStats({
        totalTrajes: totalTrajes ?? 0,
        totalRetirosActivos: totalRetirosActivos ?? 0,
        totalStockDisponible,
      })
      setProximoEvento((eventos?.[0] as ProximoEvento) ?? null)
    }

    loadStats()
  }, [])

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Panel general</h1>

      {proximoEvento && (
        <div className="mb-8 rounded-2xl border border-brand-primary bg-brand-surface p-6 text-center">
          <p className="text-lg font-medium">
            El evento más cercano es: {proximoEvento.nombre} {formatFecha(proximoEvento.fecha)}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Trajes en inventario" value={stats?.totalTrajes} />
        <StatCard label="Retiros activos" value={stats?.totalRetirosActivos} />
        <StatCard label="Unidades disponibles" value={stats?.totalStockDisponible} />
      </div>

      <div className="mt-8 flex flex-wrap gap-4">
        <Link
          to="/trajes"
          className="rounded-lg bg-brand-primary px-4 py-2 font-medium text-brand-primary-contrast hover:bg-brand-primary-hover"
        >
          Gestionar trajes
        </Link>
        <Link
          to="/historial"
          className="rounded-lg border border-brand-border px-4 py-2 font-medium text-brand-text hover:border-brand-primary"
        >
          Ver historial
        </Link>
      </div>
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div className="rounded-2xl border border-brand-border bg-brand-surface p-5">
      <p className="text-sm text-brand-text-muted">{label}</p>
      <p className="mt-1 text-3xl font-semibold text-brand-primary">{value ?? '—'}</p>
    </div>
  )
}

function hoyLocalISO() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function formatFecha(fecha: string) {
  const [y, m, d] = fecha.split('-')
  return `${d}/${m}/${y}`
}
