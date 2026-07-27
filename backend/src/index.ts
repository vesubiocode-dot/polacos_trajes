import cors from 'cors'
import express from 'express'
import { env } from './config/env.js'
import { sheetsRouter } from './routes/sheets.route.js'
import { uploadsRouter } from './routes/uploads.route.js'

const app = express()

app.use(cors({ origin: env.corsOrigin }))
app.use(express.json())

app.get('/health', (_req, res) => res.json({ ok: true }))
app.use('/api/uploads', uploadsRouter)
app.use('/api/sheets', sheetsRouter)

app.listen(env.port, () => {
  console.log(`Backend escuchando en http://localhost:${env.port}`)
})
