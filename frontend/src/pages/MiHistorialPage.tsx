import { useEffect, useState } from 'react'
import { fotoPorGenero } from '../lib/foto'
import { supabase } from '../lib/supabase'
import type { Genero } from '../types'

interface ItemDetalle {
  parte_talles: { talle: string; partes: { nombre: string; genero: Genero } }
}

interface RetiroPropio {
  id: string
  traje_id: string
  fecha_retiro: string
  trajes: {
    nombre: string
    imagen_url_femenina: string | null
    imagen_url_masculina: string | null
    imagen_url_pareja: string | null
  }
  retiro_items: ItemDetalle[]
}

export function MiHistorialPage() {
  const [retiros, setRetiros] = useState<RetiroPropio[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const { data } = await supabase
        .from('retiros')
        .select(
          'id, traje_id, fecha_retiro, trajes(nombre, imagen_url_femenina, imagen_url_masculina, imagen_url_pareja), retiro_items(parte_talles(talle, partes(nombre, genero)))',
        )
        .order('fecha_retiro', { ascending: true })

      if (data) {
        const vistos = new Set<string>()
        const primerosPorTraje = (data as unknown as RetiroPropio[]).filter((r) => {
          if (vistos.has(r.traje_id)) return false
          vistos.add(r.traje_id)
          return true
        })
        // se buscó en orden ascendente para quedarnos con el primer retiro de
        // cada traje; para mostrar se invierte a más reciente primero
        setRetiros(primerosPorTraje.reverse())
      }
      setLoading(false)
    }
    load()
  }, [])

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Mi historial</h1>

      {loading && <p className="text-brand-text-muted">Cargando…</p>}

      <div className="space-y-3">
        {retiros.map((r) => {
          const genero = r.retiro_items[0]?.parte_talles.partes.genero ?? 'mujer'
          const foto = fotoPorGenero(
            {
              imagen_url_femenina: r.trajes.imagen_url_femenina,
              imagen_url_masculina: r.trajes.imagen_url_masculina,
              imagen_url_pareja: r.trajes.imagen_url_pareja,
            },
            genero,
          )
          return (
            <div key={r.id} className="flex items-center gap-4 rounded-xl border border-brand-border bg-brand-surface p-4">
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
          )
        })}
        {!loading && retiros.length === 0 && (
          <p className="text-brand-text-muted">Todavía no retiraste ningún traje.</p>
        )}
      </div>
    </div>
  )
}

function formatFechaHora(fechaIso: string) {
  return new Date(fechaIso).toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
