import { useState } from 'react'
import type { ParteConTalles } from '../types'

interface ParteEditorProps {
  parte: ParteConTalles
  onAddTalle: (parteId: string, talle: string, stock: number) => void
  onUpdateTalleStock: (parteId: string, talleId: string, stockTotal: number) => void
  onRemoveTalle: (parteId: string, talleId: string) => void
  onRemoveParte: (parteId: string) => void
}

export function ParteEditor({
  parte,
  onAddTalle,
  onUpdateTalleStock,
  onRemoveTalle,
  onRemoveParte,
}: ParteEditorProps) {
  const [nuevoTalle, setNuevoTalle] = useState('')
  const [nuevoStock, setNuevoStock] = useState(1)

  function handleAdd() {
    if (!nuevoTalle.trim()) return
    onAddTalle(parte.id, nuevoTalle.trim(), nuevoStock)
    setNuevoTalle('')
    setNuevoStock(1)
  }

  return (
    <div className="rounded-xl border border-brand-border p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold">{parte.nombre}</h3>
        <button
          type="button"
          onClick={() => onRemoveParte(parte.id)}
          className="text-sm text-brand-primary hover:underline"
        >
          Quitar parte
        </button>
      </div>

      <div className="mb-3 space-y-2">
        {parte.talles.map((t) => (
          <div key={t.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-brand-border p-2">
            <span className="w-16 font-medium">{t.talle}</span>
            <input
              type="number"
              min={0}
              value={t.stock_total}
              onChange={(e) => onUpdateTalleStock(parte.id, t.id, Number(e.target.value))}
              className="w-20 rounded border border-brand-border bg-brand-bg px-2 py-1"
            />
            <span className="text-sm text-brand-text-muted">disponibles: {t.stock_disponible}</span>
            <button
              type="button"
              onClick={() => onRemoveTalle(parte.id, t.id)}
              className="ml-auto text-sm text-brand-primary hover:underline"
            >
              Quitar
            </button>
          </div>
        ))}
        {parte.talles.length === 0 && <p className="text-sm text-brand-text-muted">Sin talles cargados.</p>}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-sm font-medium text-brand-text-muted">Talle</label>
          <input
            value={nuevoTalle}
            onChange={(e) => setNuevoTalle(e.target.value)}
            placeholder="S, M, L, Niño 6…"
            className="w-32 rounded-lg border border-brand-border bg-brand-bg px-3 py-2"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-brand-text-muted">Stock</label>
          <input
            type="number"
            min={1}
            value={nuevoStock}
            onChange={(e) => setNuevoStock(Number(e.target.value))}
            className="w-24 rounded-lg border border-brand-border bg-brand-bg px-3 py-2"
          />
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="rounded-lg border border-brand-border px-4 py-2 font-medium hover:border-brand-primary"
        >
          + Agregar talle
        </button>
      </div>
    </div>
  )
}
