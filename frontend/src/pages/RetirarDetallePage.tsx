import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useGenero } from '../context/GeneroContext'
import { fotoPorGenero } from '../lib/foto'
import { supabase } from '../lib/supabase'
import { formatFechaHora, nombreSinDominio, sincronizarConGoogleSheets } from '../lib/sheets'
import type { Evento, TrajeConPartes } from '../types'

export function RetirarDetallePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { genero } = useGenero()
  const { profile } = useAuth()

  const [traje, setTraje] = useState<TrajeConPartes | null>(null)
  const [eventos, setEventos] = useState<Evento[]>([])
  const [loading, setLoading] = useState(true)

  const [selecciones, setSelecciones] = useState<Record<string, string>>({})
  const [eventoId, setEventoId] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const [{ data: trajeData }, { data: eventosData }] = await Promise.all([
        supabase.from('trajes').select('*, partes(*, talles:parte_talles(*))').eq('id', id).single(),
        supabase.from('eventos').select('*').order('fecha', { ascending: true }),
      ])
      if (trajeData) setTraje(trajeData as TrajeConPartes)
      if (eventosData) setEventos(eventosData as Evento[])
      setLoading(false)
    }
    load()
  }, [id])

  useEffect(() => {
    const channel = supabase
      .channel(`parte_talles-stock-${id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'parte_talles' },
        (payload) => {
          const nuevo = payload.new as { id: string; stock_disponible: number; stock_total: number }
          setTraje((prev) => {
            if (!prev) return prev
            return {
              ...prev,
              partes: prev.partes.map((p) => ({
                ...p,
                talles: p.talles.map((t) =>
                  t.id === nuevo.id
                    ? { ...t, stock_disponible: nuevo.stock_disponible, stock_total: nuevo.stock_total }
                    : t,
                ),
              })),
            }
          })
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [id])

  function handleSeleccionParte(parteId: string, parteTalleId: string) {
    setSelecciones((prev) => {
      const next = { ...prev }
      if (parteTalleId) next[parteId] = parteTalleId
      else delete next[parteId]
      return next
    })
  }

  async function handleConfirmar() {
    const parteTalleIds = Object.values(selecciones)
    if (parteTalleIds.length === 0) {
      setError('Elegí al menos una parte para retirar')
      return
    }
    if (!eventoId) {
      setError('Tenés que seleccionar el evento')
      return
    }

    setSubmitting(true)
    setError(null)

    const { error } = await supabase.rpc('registrar_retiro', {
      p_traje_id: id,
      p_evento_id: eventoId,
      p_parte_talle_ids: parteTalleIds,
    })

    setSubmitting(false)
    if (error) return setError(error.message)

    if (traje && profile) {
      const piezas = traje.partes
        .flatMap((parte) =>
          parte.talles
            .filter((t) => parteTalleIds.includes(t.id))
            .map((t) => `${parte.nombre} - Talle: ${t.talle}`),
        )
        .join(' · ')
      const evento = eventos.find((e) => e.id === eventoId)

      sincronizarConGoogleSheets({
        tipo: 'retiro',
        fecha: formatFechaHora(new Date().toISOString()),
        usuario: nombreSinDominio(profile.nombre),
        traje: traje.nombre,
        piezas,
        evento: evento?.nombre,
      })
    }

    navigate('/mi-historial')
  }

  if (!genero) return <Navigate to="/retirar" replace />
  if (loading) return <p className="text-brand-text-muted">Cargando…</p>
  if (!traje) return <p className="text-brand-text-muted">Traje no encontrado.</p>

  const partes = traje.partes.filter((p) => p.genero === genero)

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-center gap-4">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-brand-border bg-brand-surface">
          {fotoPorGenero(traje, genero) && (
            <img src={fotoPorGenero(traje, genero)!} alt={traje.nombre} className="h-full w-full object-cover" />
          )}
        </div>
        <h1 className="min-w-0 text-2xl font-semibold">{traje.nombre}</h1>
      </div>

      <div className="mb-6 rounded-2xl border border-brand-border bg-brand-surface p-6">
        <h2 className="mb-4 text-lg font-semibold">Elegí el talle de cada parte</h2>

        <div className="space-y-3">
          {partes.map((parte) => {
            const disponibles = parte.talles.filter((t) => t.stock_disponible > 0)
            return (
              <div key={parte.id} className="flex items-center gap-3">
                <span className="w-32 font-medium">{parte.nombre}</span>
                <select
                  value={selecciones[parte.id] ?? ''}
                  onChange={(e) => handleSeleccionParte(parte.id, e.target.value)}
                  disabled={disponibles.length === 0}
                  className="flex-1 rounded-lg border border-brand-border bg-brand-bg px-3 py-2 disabled:opacity-50"
                >
                  <option value="">
                    {disponibles.length === 0 ? 'Sin stock' : 'No retirar esta parte'}
                  </option>
                  {disponibles.map((t) => (
                    <option key={t.id} value={t.id}>
                      Talle {t.talle} ({t.stock_disponible} disponibles)
                    </option>
                  ))}
                </select>
              </div>
            )
          })}
          {partes.length === 0 && (
            <p className="text-sm text-brand-text-muted">Este traje todavía no tiene partes cargadas.</p>
          )}
        </div>
      </div>

      <div className="mb-6 rounded-2xl border border-brand-border bg-brand-surface p-6">
        <h2 className="mb-4 text-lg font-semibold">Evento</h2>
        {eventos.length === 0 ? (
          <p className="text-sm text-brand-text-muted">
            Todavía no hay eventos cargados. Pedile al administrador que cargue uno.
          </p>
        ) : (
          <select
            value={eventoId}
            onChange={(e) => setEventoId(e.target.value)}
            className="w-full rounded-lg border border-brand-border bg-brand-bg px-3 py-2"
          >
            <option value="">Seleccionar evento…</option>
            {eventos.map((evento) => (
              <option key={evento.id} value={evento.id}>
                {evento.nombre}
                {evento.fecha ? ` — ${evento.fecha.split('-').reverse().join('/')}` : ''}
              </option>
            ))}
          </select>
        )}
      </div>

      {error && <p className="mb-4 text-sm text-brand-primary">{error}</p>}

      <button
        type="button"
        onClick={handleConfirmar}
        disabled={submitting || eventos.length === 0}
        className="w-full rounded-lg bg-brand-primary py-3 font-medium text-brand-primary-contrast hover:bg-brand-primary-hover disabled:opacity-60"
      >
        {submitting ? 'Confirmando…' : 'Confirmar retiro'}
      </button>
    </div>
  )
}
