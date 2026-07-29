import { Router } from 'express'
import { env } from '../config/env.js'
import { getSheetsClient } from '../config/googleSheets.js'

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

sheetsRouter.post('/append', async (req, res) => {
  const sheetsClient = getSheetsClient()
  if (!sheetsClient || !env.google.spreadsheetId) {
    return res.status(503).json({ error: 'La integración con Google Sheets no está configurada' })
  }

  const body = req.body as Partial<AppendBody>

  if (!body.tipo || !body.fecha || !body.usuario || !body.traje || !body.piezas) {
    return res.status(400).json({ error: 'Faltan campos obligatorios' })
  }

  try {
    await sheetsClient.spreadsheets.values.append({
      spreadsheetId: env.google.spreadsheetId,
      range: `'${env.google.sheetName.replace(/'/g, "''")}'!A:G`,
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [
          [body.tipo, body.fecha, body.usuario, body.traje, body.piezas, body.evento ?? '', body.observaciones ?? ''],
        ],
      },
    })
    res.json({ ok: true })
  } catch (err) {
    console.error('Error escribiendo en Google Sheets:', err)
    res.status(500).json({ error: 'No se pudo escribir en Google Sheets' })
  }
})
