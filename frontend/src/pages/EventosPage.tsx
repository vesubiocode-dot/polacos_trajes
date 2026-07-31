import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import type { Evento } from '../types'

export function EventosPage() {
  const [eventos, setEventos] = useState<Evento[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [nombre, setNombre] = useState('')
  const [fecha, setFecha] = useState('')
  const [notas, setNotas] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadEventos()
  }, [])

  async function loadEventos() {
    setLoading(true)
    const { data } = await supabase.from('eventos').select('*').order('fecha', { ascending: true })
    if (data) setEventos(data as Evento[])
    setLoading(false)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!nombre.trim()) return
    if (fecha && fecha < hoyLocalISO()) {
      setError('No podés cargar una fecha anterior a hoy')
      return
    }
    setSubmitting(true)
    setError(null)

    const { error } = await supabase.from('eventos').insert({
      nombre: nombre.trim(),
      fecha: fecha || null,
      notas: notas || null,
    })

    setSubmitting(false)
    if (error) return setError(error.message)

    setNombre('')
    setFecha('')
    setNotas('')
    loadEventos()
  }

  async function handleEliminar(id: string) {
    const { error } = await supabase.from('eventos').delete().eq('id', id)
    if (error) {
      if (error.code === '23503') {
        return setError('No se puede eliminar: este evento ya tiene retiros registrados.')
      }
      return setError(error.message)
    }
    setEventos((prev) => prev.filter((e) => e.id !== id))
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Eventos</h1>
      <p className="mb-6 text-sm text-brand-text-muted">
        Catálogo global de eventos. Se reutilizan al registrar un retiro, sin importar el traje.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mb-8 grid grid-cols-1 gap-4 rounded-2xl border border-brand-border bg-brand-surface p-6 sm:grid-cols-2"
      >
        <div>
          <label className="mb-1 block text-sm font-medium text-brand-text-muted">Nombre del evento</label>
          <input
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej: Función de gala, Ensayo general…"
            className="w-full rounded-lg border border-brand-border bg-brand-bg px-3 py-2"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-brand-text-muted">Fecha</label>
          <input
            type="date"
            min={hoyLocalISO()}
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="w-full rounded-lg border border-brand-border bg-brand-bg px-3 py-2"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-sm font-medium text-brand-text-muted">Notas</label>
          <input
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            className="w-full rounded-lg border border-brand-border bg-brand-bg px-3 py-2"
          />
        </div>

        {error && <p className="text-sm text-brand-primary sm:col-span-2">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-brand-primary px-4 py-2 font-medium text-brand-primary-contrast hover:bg-brand-primary-hover disabled:opacity-60 sm:col-span-2"
        >
          {submitting ? 'Guardando…' : '+ Cargar evento'}
        </button>
      </form>

      {loading && <p className="text-brand-text-muted">Cargando…</p>}

      <div className="space-y-2">
        {eventos.map((evento) => (
          <div
            key={evento.id}
            className="flex flex-wrap items-center gap-3 rounded-lg border border-brand-border bg-brand-surface p-4"
          >
            <div className="min-w-0 flex-1">
              <p className="font-medium">{evento.nombre}</p>
              <p className="text-sm text-brand-text-muted">
                {evento.fecha ? formatFecha(evento.fecha) : 'Sin fecha'}
                {evento.notas ? ` · ${evento.notas}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleEliminar(evento.id)}
              className="rounded-lg border border-brand-border px-3 py-1 text-sm text-brand-primary hover:border-brand-primary"
            >
              Eliminar
            </button>
          </div>
        ))}
        {!loading && eventos.length === 0 && (
          <p className="text-brand-text-muted">Todavía no hay eventos cargados.</p>
        )}
      </div>
    </div>
  )
}

function formatFecha(fecha: string) {
  const [y, m, d] = fecha.split('-')
  return `${d}/${m}/${y}`
}

function hoyLocalISO() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
