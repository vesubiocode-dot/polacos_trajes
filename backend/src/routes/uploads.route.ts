import { Router } from 'express'
import { cloudinary } from '../config/cloudinary.js'
import { env } from '../config/env.js'

export const uploadsRouter = Router()

const ALLOWED_FOLDERS = new Set(['trajes'])

uploadsRouter.get('/signature', (req, res) => {
  const folder = typeof req.query.folder === 'string' ? req.query.folder : 'trajes'

  if (!ALLOWED_FOLDERS.has(folder)) {
    return res.status(400).json({ error: `Carpeta no permitida: ${folder}` })
  }

  const timestamp = Math.round(Date.now() / 1000)
  const signature = cloudinary.utils.api_sign_request({ timestamp, folder }, env.cloudinary.apiSecret)

  res.json({ signature, timestamp, apiKey: env.cloudinary.apiKey, folder })
})
