import { authHeaders } from './supabase'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL

interface SincronizarPayload {
  tipo: 'retiro' | 'devolucion'
  fecha: string
  usuario: string
  traje: string
  piezas: string
  evento?: string
  observaciones?: string
}

export function nombreSinDominio(nombre: string) {
  return nombre.includes('@') ? nombre.split('@')[0] : nombre
}

export function formatFechaHora(fechaIso: string) {
  return new Date(fechaIso).toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** Best-effort: la fuente de verdad es la tabla `auditoria` en Supabase. Si
 * falla la escritura en Sheets (red, cuota, etc.) no se le muestra error al
 * usuario ni se bloquea el flujo. */
export async function sincronizarConGoogleSheets(payload: SincronizarPayload) {
  try {
    await fetch(`${apiBaseUrl}/api/sheets/append`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await authHeaders()) },
      body: JSON.stringify(payload),
    })
  } catch (err) {
    console.error('No se pudo sincronizar con Google Sheets:', err)
  }
}
