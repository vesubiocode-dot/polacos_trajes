import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ParteEditor } from '../components/ParteEditor'
import { supabase } from '../lib/supabase'
import { uploadImage } from '../lib/cloudinary'
import type { Genero, ParteConTalles } from '../types'

export function TrajeFormPage() {
  const { id } = useParams()
  const isNew = !id || id === 'nuevo'
  const navigate = useNavigate()

  const [nombre, setNombre] = useState('')
  const [imagenUrlFemenina, setImagenUrlFemenina] = useState<string | null>(null)
  const [imagenPublicIdFemenina, setImagenPublicIdFemenina] = useState<string | null>(null)
  const [imagenUrlMasculina, setImagenUrlMasculina] = useState<string | null>(null)
  const [imagenPublicIdMasculina, setImagenPublicIdMasculina] = useState<string | null>(null)
  const [imagenUrlPareja, setImagenUrlPareja] = useState<string | null>(null)
  const [imagenPublicIdPareja, setImagenPublicIdPareja] = useState<string | null>(null)
  const [uploadingFemenina, setUploadingFemenina] = useState(false)
  const [uploadingMasculina, setUploadingMasculina] = useState(false)
  const [uploadingPareja, setUploadingPareja] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [partes, setPartes] = useState<ParteConTalles[]>([])

  useEffect(() => {
    if (!isNew) loadTraje(id!)
  }, [id, isNew])

  async function loadTraje(trajeId: string) {
    const { data: traje } = await supabase.from('trajes').select('*').eq('id', trajeId).single()
    if (traje) {
      setNombre(traje.nombre)
      setImagenUrlFemenina(traje.imagen_url_femenina)
      setImagenPublicIdFemenina(traje.imagen_public_id_femenina)
      setImagenUrlMasculina(traje.imagen_url_masculina)
      setImagenPublicIdMasculina(traje.imagen_public_id_masculina)
      setImagenUrlPareja(traje.imagen_url_pareja)
      setImagenPublicIdPareja(traje.imagen_public_id_pareja)
    }
    const { data: parteRows } = await supabase
      .from('partes')
      .select('*, talles:parte_talles(*)')
      .eq('traje_id', trajeId)
      .order('created_at', { ascending: true })
    if (parteRows) setPartes(parteRows as ParteConTalles[])
  }

  async function handleFileChangeFemenina(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingFemenina(true)
    setError(null)
    try {
      const { url, publicId } = await uploadImage(file, 'trajes')
      setImagenUrlFemenina(url)
      setImagenPublicIdFemenina(publicId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al subir la imagen')
    } finally {
      setUploadingFemenina(false)
    }
  }

  async function handleFileChangeMasculina(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingMasculina(true)
    setError(null)
    try {
      const { url, publicId } = await uploadImage(file, 'trajes')
      setImagenUrlMasculina(url)
      setImagenPublicIdMasculina(publicId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al subir la imagen')
    } finally {
      setUploadingMasculina(false)
    }
  }

  async function handleFileChangePareja(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingPareja(true)
    setError(null)
    try {
      const { url, publicId } = await uploadImage(file, 'trajes')
      setImagenUrlPareja(url)
      setImagenPublicIdPareja(publicId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al subir la imagen')
    } finally {
      setUploadingPareja(false)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)

    const payload = {
      nombre,
      imagen_url_femenina: imagenUrlFemenina,
      imagen_public_id_femenina: imagenPublicIdFemenina,
      imagen_url_masculina: imagenUrlMasculina,
      imagen_public_id_masculina: imagenPublicIdMasculina,
      imagen_url_pareja: imagenUrlPareja,
      imagen_public_id_pareja: imagenPublicIdPareja,
    }

    if (isNew) {
      const { data, error } = await supabase.from('trajes').insert(payload).select('id').single()
      setSaving(false)
      if (error) return setError(error.message)
      navigate(`/trajes/${data.id}`, { replace: true })
    } else {
      const { error } = await supabase.from('trajes').update(payload).eq('id', id)
      setSaving(false)
      if (error) return setError(error.message)
      navigate('/trajes')
    }
  }

  async function handleAddParte(genero: Genero, nombreParte: string) {
    if (!nombreParte.trim() || isNew) return
    const { data, error } = await supabase
      .from('partes')
      .insert({ traje_id: id, nombre: nombreParte.trim(), genero })
      .select('*')
      .single()

    if (!error && data) {
      setPartes((prev) => [...prev, { ...(data as ParteConTalles), talles: [] }])
    }
  }

  async function handleRemoveParte(parteId: string) {
    await supabase.from('partes').delete().eq('id', parteId)
    setPartes((prev) => prev.filter((p) => p.id !== parteId))
  }

  async function handleAddTalle(parteId: string, talle: string, stock: number) {
    const { data, error } = await supabase
      .from('parte_talles')
      .insert({ parte_id: parteId, talle, stock_total: stock, stock_disponible: stock })
      .select('*')
      .single()

    if (!error && data) {
      setPartes((prev) =>
        prev.map((p) => (p.id === parteId ? { ...p, talles: [...p.talles, data] } : p)),
      )
    }
  }

  async function handleUpdateTalleStock(parteId: string, talleId: string, stockTotal: number) {
    await supabase.from('parte_talles').update({ stock_total: stockTotal }).eq('id', talleId)
    setPartes((prev) =>
      prev.map((p) =>
        p.id === parteId
          ? { ...p, talles: p.talles.map((t) => (t.id === talleId ? { ...t, stock_total: stockTotal } : t)) }
          : p,
      ),
    )
  }

  async function handleRemoveTalle(parteId: string, talleId: string) {
    await supabase.from('parte_talles').delete().eq('id', talleId)
    setPartes((prev) =>
      prev.map((p) => (p.id === parteId ? { ...p, talles: p.talles.filter((t) => t.id !== talleId) } : p)),
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold">{isNew ? 'Nuevo traje' : 'Editar traje'}</h1>

      <form onSubmit={handleSubmit} className="rounded-2xl border border-brand-border bg-brand-surface p-6">
        <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-4">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-brand-border bg-brand-bg">
              {imagenUrlFemenina && (
                <img src={imagenUrlFemenina} alt="Vista previa femenina" className="h-full w-full object-cover" />
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-brand-text-muted">Foto Femenina</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChangeFemenina}
                disabled={uploadingFemenina}
              />
              {uploadingFemenina && <p className="text-sm text-brand-text-muted">Subiendo…</p>}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-brand-border bg-brand-bg">
              {imagenUrlMasculina && (
                <img src={imagenUrlMasculina} alt="Vista previa masculina" className="h-full w-full object-cover" />
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-brand-text-muted">Foto Masculina</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChangeMasculina}
                disabled={uploadingMasculina}
              />
              {uploadingMasculina && <p className="text-sm text-brand-text-muted">Subiendo…</p>}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-brand-border bg-brand-bg">
              {imagenUrlPareja && (
                <img src={imagenUrlPareja} alt="Vista previa en pareja" className="h-full w-full object-cover" />
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-brand-text-muted">Foto en Pareja / Conjunto</label>
              <input type="file" accept="image/*" onChange={handleFileChangePareja} disabled={uploadingPareja} />
              {uploadingPareja && <p className="text-sm text-brand-text-muted">Subiendo…</p>}
            </div>
          </div>
        </div>

        <label className="mb-1 block text-sm font-medium text-brand-text-muted">Nombre / Título</label>
        <input
          required
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          className="mb-4 w-full rounded-lg border border-brand-border bg-brand-bg px-3 py-2 outline-none focus:border-brand-primary"
        />

        {error && <p className="mb-4 text-sm text-brand-primary">{error}</p>}

        <button
          type="submit"
          disabled={saving || uploadingFemenina || uploadingMasculina || uploadingPareja}
          className="rounded-lg bg-brand-primary px-4 py-2 font-medium text-brand-primary-contrast hover:bg-brand-primary-hover disabled:opacity-60"
        >
          {saving ? 'Guardando…' : 'Guardar traje'}
        </button>
      </form>

      {!isNew && (
        <>
          <SeccionGenero
            titulo="Femenino"
            genero="mujer"
            partes={partes.filter((p) => p.genero === 'mujer')}
            onAddParte={handleAddParte}
            onAddTalle={handleAddTalle}
            onUpdateTalleStock={handleUpdateTalleStock}
            onRemoveTalle={handleRemoveTalle}
            onRemoveParte={handleRemoveParte}
          />
          <SeccionGenero
            titulo="Masculino"
            genero="hombre"
            partes={partes.filter((p) => p.genero === 'hombre')}
            onAddParte={handleAddParte}
            onAddTalle={handleAddTalle}
            onUpdateTalleStock={handleUpdateTalleStock}
            onRemoveTalle={handleRemoveTalle}
            onRemoveParte={handleRemoveParte}
          />
        </>
      )}
    </div>
  )
}

interface SeccionGeneroProps {
  titulo: string
  genero: Genero
  partes: ParteConTalles[]
  onAddParte: (genero: Genero, nombre: string) => void
  onAddTalle: (parteId: string, talle: string, stock: number) => void
  onUpdateTalleStock: (parteId: string, talleId: string, stockTotal: number) => void
  onRemoveTalle: (parteId: string, talleId: string) => void
  onRemoveParte: (parteId: string) => void
}

function SeccionGenero({
  titulo,
  genero,
  partes,
  onAddParte,
  onAddTalle,
  onUpdateTalleStock,
  onRemoveTalle,
  onRemoveParte,
}: SeccionGeneroProps) {
  const [nuevaParte, setNuevaParte] = useState('')

  function handleAdd() {
    if (!nuevaParte.trim()) return
    onAddParte(genero, nuevaParte.trim())
    setNuevaParte('')
  }

  return (
    <div className="mt-6 rounded-2xl border border-brand-border bg-brand-surface p-6">
      <h2 className="mb-4 text-lg font-semibold">Partes — {titulo}</h2>

      <div className="mb-4 space-y-4">
        {partes.map((parte) => (
          <ParteEditor
            key={parte.id}
            parte={parte}
            onAddTalle={onAddTalle}
            onUpdateTalleStock={onUpdateTalleStock}
            onRemoveTalle={onRemoveTalle}
            onRemoveParte={onRemoveParte}
          />
        ))}
        {partes.length === 0 && (
          <p className="text-sm text-brand-text-muted">Todavía no hay partes cargadas para {titulo.toLowerCase()}.</p>
        )}
      </div>

      <div className="flex items-end gap-3">
        <div>
          <label className="mb-1 block text-sm font-medium text-brand-text-muted">Nueva parte</label>
          <input
            value={nuevaParte}
            onChange={(e) => setNuevaParte(e.target.value)}
            placeholder="Sombrero, Pantalón, Saco…"
            className="w-64 rounded-lg border border-brand-border bg-brand-bg px-3 py-2"
          />
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="rounded-lg border border-brand-border px-4 py-2 font-medium hover:border-brand-primary"
        >
          + Agregar parte
        </button>
      </div>
    </div>
  )
}
