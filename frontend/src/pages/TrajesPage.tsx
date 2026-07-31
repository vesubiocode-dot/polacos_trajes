import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ConfirmModal } from '../components/ConfirmModal'
import { deleteImages } from '../lib/cloudinary'
import { supabase } from '../lib/supabase'
import type { TrajeConPartes } from '../types'

export function TrajesPage() {
  const [trajes, setTrajes] = useState<TrajeConPartes[]>([])
  const [loading, setLoading] = useState(true)
  const [trajeAEliminar, setTrajeAEliminar] = useState<TrajeConPartes | null>(null)
  const [eliminando, setEliminando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadTrajes()
  }, [])

  async function loadTrajes() {
    setLoading(true)
    const { data, error } = await supabase
      .from('trajes')
      .select('*, partes(*, talles:parte_talles(*))')
      .order('created_at', { ascending: false })

    if (!error && data) setTrajes(data as TrajeConPartes[])
    setLoading(false)
  }

  async function handleEliminar() {
    if (!trajeAEliminar) return
    setEliminando(true)
    setError(null)

    const { error } = await supabase.from('trajes').delete().eq('id', trajeAEliminar.id)

    setEliminando(false)
    if (error) {
      setTrajeAEliminar(null)
      if (error.code === '23503') {
        return setError('No se puede eliminar: este traje tiene retiros registrados en el historial.')
      }
      return setError(error.message)
    }

    deleteImages(
      [
        trajeAEliminar.imagen_public_id_femenina,
        trajeAEliminar.imagen_public_id_masculina,
        trajeAEliminar.imagen_public_id_pareja,
      ].filter((id): id is string => Boolean(id)),
    )

    setTrajes((prev) => prev.filter((t) => t.id !== trajeAEliminar.id))
    setTrajeAEliminar(null)
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Inventario de trajes</h1>
        <Link
          to="/trajes/nuevo"
          className="rounded-lg bg-brand-primary px-4 py-2 font-medium text-brand-primary-contrast hover:bg-brand-primary-hover"
        >
          + Nuevo traje
        </Link>
      </div>

      {error && <p className="mb-4 text-sm text-brand-primary">{error}</p>}
      {loading && <p className="text-brand-text-muted">Cargando…</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {trajes.map((traje) => {
          const stockTotal = traje.partes.reduce(
            (acc, parte) => acc + parte.talles.reduce((sum, t) => sum + t.stock_disponible, 0),
            0,
          )
          return (
            <Link
              key={traje.id}
              to={`/trajes/${traje.id}`}
              className="relative overflow-hidden rounded-2xl border border-brand-border bg-brand-surface transition hover:border-brand-primary"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  setTrajeAEliminar(traje)
                }}
                aria-label="Eliminar traje"
                className="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-brand-bg text-brand-primary shadow hover:bg-brand-primary hover:text-brand-primary-contrast"
              >
                🗑
              </button>

              <div className="grid grid-cols-3 gap-px bg-brand-border">
                <div className="aspect-square bg-brand-bg">
                  {traje.imagen_url_femenina && (
                    <img
                      src={traje.imagen_url_femenina}
                      alt={`${traje.nombre} (femenino)`}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="aspect-square bg-brand-bg">
                  {traje.imagen_url_masculina && (
                    <img
                      src={traje.imagen_url_masculina}
                      alt={`${traje.nombre} (masculino)`}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="aspect-square bg-brand-bg">
                  {traje.imagen_url_pareja && (
                    <img
                      src={traje.imagen_url_pareja}
                      alt={`${traje.nombre} (pareja)`}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
              </div>
              <div className="grid grid-cols-3 text-center text-xs text-brand-text-muted">
                <span className="py-1">Femenino</span>
                <span className="py-1">Masculino</span>
                <span className="py-1">Pareja</span>
              </div>
              <div className="p-4">
                <p className="font-semibold">{traje.nombre}</p>
                <p className="mt-2 text-sm">
                  <span className="font-medium text-brand-primary">{stockTotal}</span> unidades disponibles ·{' '}
                  {traje.partes.length} parte(s)
                </p>
              </div>
            </Link>
          )
        })}
      </div>

      {!loading && trajes.length === 0 && (
        <p className="text-brand-text-muted">Todavía no hay trajes cargados.</p>
      )}

      {trajeAEliminar && (
        <ConfirmModal
          pregunta={`¿Estás seguro de que deseas eliminar "${trajeAEliminar.nombre}"? Esta acción no se puede deshacer.`}
          onConfirm={handleEliminar}
          onCancel={() => setTrajeAEliminar(null)}
          confirmando={eliminando}
        />
      )}
    </div>
  )
}
