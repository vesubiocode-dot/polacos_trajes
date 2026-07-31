import { useEffect, useMemo, useState } from 'react'
import { ConfirmModal } from '../components/ConfirmModal'
import { fotoPorGenero } from '../lib/foto'
import { formatFechaHora, nombreSinDominio, sincronizarConGoogleSheets } from '../lib/sheets'
import { supabase } from '../lib/supabase'
import type { EstadoRetiro, Genero } from '../types'

const GOOGLE_SHEET_URL = import.meta.env.VITE_GOOGLE_SHEET_URL

interface ItemDetalle {
  parte_talles: { talle: string; partes: { nombre: string; genero: Genero } }
}

interface RetiroHistorial {
  id: string
  fecha_retiro: string
  estado: EstadoRetiro
  trajes: {
    nombre: string
    imagen_url_femenina: string | null
    imagen_url_masculina: string | null
    imagen_url_pareja: string | null
  }
  eventos: { nombre: string }
  perfiles: { nombre: string }
  retiro_items: ItemDetalle[]
}

export function HistorialAdminPage() {
  const [retiros, setRetiros] = useState<RetiroHistorial[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'historial' | 'devoluciones'>('historial')

  const [filtrosVisibles, setFiltrosVisibles] = useState(false)
  const [filtroGenero, setFiltroGenero] = useState('')
  const [filtroTraje, setFiltroTraje] = useState('')
  const [filtroUsuario, setFiltroUsuario] = useState('')

  const [retiroAConfirmar, setRetiroAConfirmar] = useState<RetiroHistorial | null>(null)
  const [confirmando, setConfirmando] = useState(false)
  const [retiroAEliminar, setRetiroAEliminar] = useState<RetiroHistorial | null>(null)
  const [eliminando, setEliminando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    const { data } = await supabase
      .from('retiros')
      .select(
        'id, fecha_retiro, estado, trajes(nombre, imagen_url_femenina, imagen_url_masculina, imagen_url_pareja), eventos(nombre), perfiles(nombre), retiro_items(parte_talles(talle, partes(nombre, genero)))',
      )
      .order('fecha_retiro', { ascending: false })
    if (data) setRetiros(data as unknown as RetiroHistorial[])
    setLoading(false)
  }

  const trajesDisponibles = useMemo(
    () => Array.from(new Set(retiros.map((r) => r.trajes.nombre))).sort(),
    [retiros],
  )
  const usuariosDisponibles = useMemo(
    () => Array.from(new Set(retiros.map((r) => nombreSinDominio(r.perfiles.nombre)))).sort(),
    [retiros],
  )

  function generoDe(r: RetiroHistorial): Genero | null {
    return r.retiro_items[0]?.parte_talles.partes.genero ?? null
  }

  function cumpleFiltros(r: RetiroHistorial) {
    if (filtroGenero && generoDe(r) !== filtroGenero) return false
    if (filtroTraje && r.trajes.nombre !== filtroTraje) return false
    if (filtroUsuario && nombreSinDominio(r.perfiles.nombre) !== filtroUsuario) return false
    return true
  }

  const lista = retiros.filter((r) => r.estado === (tab === 'historial' ? 'retirado' : 'devuelto')).filter(cumpleFiltros)

  async function handleConfirmarDevolucion() {
    if (!retiroAConfirmar) return
    setConfirmando(true)
    setError(null)
    const { error } = await supabase.rpc('marcar_devuelto', { p_retiro_id: retiroAConfirmar.id })
    setConfirmando(false)
    setRetiroAConfirmar(null)
    if (error) return setError(error.message)

    sincronizarConGoogleSheets({
      tipo: 'devolucion',
      fecha: formatFechaHora(new Date().toISOString()),
      usuario: nombreSinDominio(retiroAConfirmar.perfiles.nombre),
      traje: retiroAConfirmar.trajes.nombre,
      piezas: retiroAConfirmar.retiro_items
        .map((item) => `${item.parte_talles.partes.nombre} - Talle: ${item.parte_talles.talle}`)
        .join(' · '),
      observaciones: 'Devuelto completo',
    })

    load()
  }

  async function handleEliminarDefinitivo() {
    if (!retiroAEliminar) return
    setEliminando(true)
    setError(null)
    const { error } = await supabase.from('retiros').delete().eq('id', retiroAEliminar.id)
    setEliminando(false)
    setRetiroAEliminar(null)
    if (error) return setError(error.message)
    load()
  }

  function handleVerBitacora() {
    if (!GOOGLE_SHEET_URL) {
      setError('Falta configurar VITE_GOOGLE_SHEET_URL')
      return
    }
    window.open(GOOGLE_SHEET_URL, '_blank', 'noopener,noreferrer')
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold">{tab === 'historial' ? 'Historial de retiros' : 'Devoluciones'}</h1>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleVerBitacora}
            className="rounded-lg bg-brand-primary px-4 py-2 text-sm font-medium text-brand-primary-contrast hover:bg-brand-primary-hover"
          >
            Ver Bitácora (Google Sheets)
          </button>
          <button
            type="button"
            onClick={() => setFiltrosVisibles((v) => !v)}
            className="rounded-lg border border-brand-border px-4 py-2 text-sm font-medium hover:border-brand-primary"
          >
            Filtrar
          </button>
        </div>
      </div>

      <div className="mb-6 flex gap-4 border-b border-brand-border">
        {(['historial', 'devoluciones'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 px-1 pb-2 text-sm font-medium capitalize transition ${
              tab === t ? 'border-brand-primary text-brand-primary' : 'border-transparent text-brand-text-muted'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {filtrosVisibles && (
        <div className="mb-6 grid grid-cols-1 gap-4 rounded-xl border border-brand-border bg-brand-surface p-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-brand-text-muted">Género</label>
            <select
              value={filtroGenero}
              onChange={(e) => setFiltroGenero(e.target.value)}
              className="w-full rounded-lg border border-brand-border bg-brand-bg px-3 py-2"
            >
              <option value="">Todos</option>
              <option value="hombre">Masculino</option>
              <option value="mujer">Femenino</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-brand-text-muted">Traje</label>
            <select
              value={filtroTraje}
              onChange={(e) => setFiltroTraje(e.target.value)}
              className="w-full rounded-lg border border-brand-border bg-brand-bg px-3 py-2"
            >
              <option value="">Todos</option>
              {trajesDisponibles.map((nombre) => (
                <option key={nombre} value={nombre}>
                  {nombre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-brand-text-muted">Usuario</label>
            <select
              value={filtroUsuario}
              onChange={(e) => setFiltroUsuario(e.target.value)}
              className="w-full rounded-lg border border-brand-border bg-brand-bg px-3 py-2"
            >
              <option value="">Todos</option>
              {usuariosDisponibles.map((nombre) => (
                <option key={nombre} value={nombre}>
                  {nombre}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {error && <p className="mb-4 text-sm text-brand-primary">{error}</p>}
      {loading && <p className="text-brand-text-muted">Cargando…</p>}

      <div className="space-y-3">
        {lista.map((r) => {
          const foto = fotoPorGenero(
            {
              imagen_url_femenina: r.trajes.imagen_url_femenina,
              imagen_url_masculina: r.trajes.imagen_url_masculina,
              imagen_url_pareja: r.trajes.imagen_url_pareja,
            },
            generoDe(r) ?? 'mujer',
          )
          return (
          <div
            key={r.id}
            className={`flex flex-col gap-3 rounded-xl border border-brand-border bg-brand-surface p-4 sm:flex-row sm:items-center sm:gap-4 ${
              tab === 'devoluciones' ? 'opacity-50' : ''
            }`}
          >
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-brand-bg">
                {foto && <img src={foto} alt={r.trajes.nombre} className="h-full w-full object-cover" />}
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-semibold">{r.trajes.nombre}</p>
                <p className="text-sm text-brand-text-muted">
                  {r.retiro_items
                    .map((item) => `${item.parte_talles.partes.nombre} - Talle: ${item.parte_talles.talle}`)
                    .join(' · ')}
                </p>
                <p className="mt-1 text-xs text-brand-text-muted">{formatFechaHora(r.fecha_retiro)}</p>
              </div>
            </div>

            <div className="flex flex-1 flex-wrap items-center gap-2 sm:flex-col sm:items-end sm:gap-1">
              <span className="rounded-full bg-brand-bg px-3 py-1 text-sm text-brand-text-muted">
                {nombreSinDominio(r.perfiles.nombre)}
              </span>
              <span className="rounded-full bg-brand-bg px-3 py-1 text-sm text-brand-text-muted">
                {r.eventos.nombre}
              </span>
            </div>

            {tab === 'historial' && (
              <button
                type="button"
                onClick={() => setRetiroAConfirmar(r)}
                aria-label="Marcar como devuelto"
                className="self-end flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-brand-primary hover:bg-brand-bg sm:ml-2 sm:self-auto"
              >
                ✕
              </button>
            )}

            {tab === 'devoluciones' && (
              <button
                type="button"
                onClick={() => setRetiroAEliminar(r)}
                aria-label="Eliminar definitivamente"
                className="self-end flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-brand-primary hover:bg-brand-bg sm:ml-2 sm:self-auto"
              >
                ✕
              </button>
            )}
          </div>
          )
        })}
        {!loading && lista.length === 0 && (
          <p className="text-brand-text-muted">
            {tab === 'historial' ? 'Todavía no hay retiros registrados.' : 'Todavía no hay devoluciones registradas.'}
          </p>
        )}
      </div>

      {retiroAConfirmar && (
        <ConfirmModal
          pregunta={`¿${nombreSinDominio(retiroAConfirmar.perfiles.nombre)} devolvió todas las piezas del traje?`}
          onConfirm={handleConfirmarDevolucion}
          onCancel={() => setRetiroAConfirmar(null)}
          confirmando={confirmando}
        />
      )}

      {retiroAEliminar && (
        <ConfirmModal
          pregunta="¿Eliminar definitivamente este registro? Esta acción no se puede deshacer."
          onConfirm={handleEliminarDefinitivo}
          onCancel={() => setRetiroAEliminar(null)}
          confirmando={eliminando}
        />
      )}
    </div>
  )
}
