import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useGenero } from '../context/GeneroContext'
import { fotoPorGenero } from '../lib/foto'
import { supabase } from '../lib/supabase'
import type { TrajeConPartes } from '../types'

export function RetirarTrajesPage() {
  const { genero, setGenero } = useGenero()
  const [trajes, setTrajes] = useState<TrajeConPartes[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!genero) return

    async function load() {
      setLoading(true)
      const { data, error } = await supabase
        .from('trajes')
        .select('*, partes(*, talles:parte_talles(*))')
        .order('nombre', { ascending: true })
      if (!error && data) setTrajes(data as TrajeConPartes[])
      setLoading(false)
    }
    load()
  }, [genero])

  useEffect(() => {
    if (!genero) return

    const channel = supabase
      .channel('parte_talles-stock-lista')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'parte_talles' },
        (payload) => {
          const nuevo = payload.new as { id: string; stock_disponible: number; stock_total: number }
          setTrajes((prev) =>
            prev.map((t) => ({
              ...t,
              partes: t.partes.map((p) => ({
                ...p,
                talles: p.talles.map((tl) =>
                  tl.id === nuevo.id
                    ? { ...tl, stock_disponible: nuevo.stock_disponible, stock_total: nuevo.stock_total }
                    : tl,
                ),
              })),
            })),
          )
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [genero])

  if (!genero) {
    return (
      <div className="mx-auto max-w-md text-center">
        <h1 className="mb-6 text-2xl font-semibold">¿Cuál es tu género?</h1>
        <div className="flex gap-4">
          {(['hombre', 'mujer'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGenero(g)}
              className="flex-1 rounded-2xl border border-brand-border bg-brand-surface py-8 text-lg font-medium capitalize transition hover:border-brand-primary"
            >
              {g}
            </button>
          ))}
        </div>
      </div>
    )
  }

  const trajesConPartes = trajes.filter((t) => t.partes.some((p) => p.genero === genero))

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold capitalize">Trajes de {genero}</h1>
        <button
          type="button"
          onClick={() => setGenero(null)}
          className="text-sm text-brand-text-muted hover:text-brand-text"
        >
          Cambiar género
        </button>
      </div>

      {loading && <p className="text-brand-text-muted">Cargando…</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {trajesConPartes.map((traje) => {
          const partesGenero = traje.partes.filter((p) => p.genero === genero)
          const stockTotal = partesGenero.reduce(
            (acc, parte) => acc + parte.talles.reduce((sum, t) => sum + t.stock_disponible, 0),
            0,
          )
          return (
            <Link
              key={traje.id}
              to={`/retirar/${traje.id}`}
              className="overflow-hidden rounded-2xl border border-brand-border bg-brand-surface transition hover:border-brand-primary"
            >
              <div className="aspect-square w-full bg-brand-bg">
                {fotoPorGenero(traje, genero) && (
                  <img src={fotoPorGenero(traje, genero)!} alt={traje.nombre} className="h-full w-full object-cover" />
                )}
              </div>
              <div className="p-4">
                <p className="font-semibold">{traje.nombre}</p>
                <p className="mt-1 text-sm text-brand-text-muted">
                  {stockTotal > 0 ? `${stockTotal} unidades disponibles` : 'Sin stock disponible'}
                </p>
              </div>
            </Link>
          )
        })}
      </div>

      {!loading && trajesConPartes.length === 0 && (
        <p className="text-brand-text-muted">Todavía no hay trajes de {genero} cargados.</p>
      )}
    </div>
  )
}
