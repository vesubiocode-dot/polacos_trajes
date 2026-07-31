import { Router } from 'express'
import { env } from '../config/env.js'
import { getSheetsClient } from '../config/googleSheets.js'
import { requireAuth } from '../middleware/auth.js'

export const sheetsRouter = Router()

interface AppendBody {
  tipo: 'retiro' | 'devolucion'
  fecha: string
  usuario: string
  traje: string
  piezas: string
  evento?: string
  observaciones?: string
}

const CAMPOS_REQUERIDOS = ['tipo', 'fecha', 'usuario', 'traje', 'piezas'] as const
const MAX_LARGO = 500

sheetsRouter.post('/append', requireAuth, async (req, res) => {
  const sheetsClient = getSheetsClient()
  if (!sheetsClient || !env.google.spreadsheetId) {
    return res.status(503).json({ error: 'La integración con Google Sheets no está configurada' })
  }

  const body = req.body as Partial<Record<keyof AppendBody, unknown>>

  for (const campo of CAMPOS_REQUERIDOS) {
    if (typeof body[campo] !== 'string' || !body[campo] || (body[campo] as string).length > MAX_LARGO) {
      return res.status(400).json({ error: `Campo inválido: ${campo}` })
    }
  }
  for (const campo of ['evento', 'observaciones'] as const) {
    if (body[campo] !== undefined && (typeof body[campo] !== 'string' || (body[campo] as string).length > MAX_LARGO)) {
      return res.status(400).json({ error: `Campo inválido: ${campo}` })
    }
  }
  if (body.tipo !== 'retiro' && body.tipo !== 'devolucion') {
    return res.status(400).json({ error: 'tipo inválido' })
  }

  const validBody = body as unknown as AppendBody

  try {
    await sheetsClient.spreadsheets.values.append({
      spreadsheetId: env.google.spreadsheetId,
      range: `'${env.google.sheetName.replace(/'/g, "''")}'!A:G`,
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [
          [
            validBody.tipo,
            validBody.fecha,
            validBody.usuario,
            validBody.traje,
            validBody.piezas,
            validBody.evento ?? '',
            validBody.observaciones ?? '',
          ],
        ],
      },
    })
    res.json({ ok: true })
  } catch (err) {
    console.error('Error escribiendo en Google Sheets:', err)
    res.status(500).json({ error: 'No se pudo escribir en Google Sheets' })
  }
})
