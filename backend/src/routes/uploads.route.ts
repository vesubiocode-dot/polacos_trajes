import { Router } from 'express'
import { cloudinary } from '../config/cloudinary.js'
import { env } from '../config/env.js'
import { requireAdmin, requireAuth } from '../middleware/auth.js'

export const uploadsRouter = Router()

const ALLOWED_FOLDERS = new Set(['trajes'])

uploadsRouter.get('/signature', requireAuth, requireAdmin, (req, res) => {
  const folder = typeof req.query.folder === 'string' ? req.query.folder : 'trajes'

  if (!ALLOWED_FOLDERS.has(folder)) {
    return res.status(400).json({ error: `Carpeta no permitida: ${folder}` })
  }

  const timestamp = Math.round(Date.now() / 1000)
  const signature = cloudinary.utils.api_sign_request({ timestamp, folder }, env.cloudinary.apiSecret)

  res.json({ signature, timestamp, apiKey: env.cloudinary.apiKey, folder })
})

uploadsRouter.post('/delete', requireAuth, requireAdmin, async (req, res) => {
  const publicIds = req.body?.publicIds
  if (!Array.isArray(publicIds) || publicIds.some((id) => typeof id !== 'string')) {
    return res.status(400).json({ error: 'publicIds debe ser un array de strings' })
  }

  const results = await Promise.allSettled(publicIds.map((id) => cloudinary.uploader.destroy(id)))
  const fallidos = results.filter((r) => r.status === 'rejected').length

  res.json({ ok: true, eliminadas: publicIds.length - fallidos, fallidas: fallidos })
})
