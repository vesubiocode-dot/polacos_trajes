import type { NextFunction, Request, Response } from 'express'
import { createUserClient } from '../config/supabase.js'

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      supabase: ReturnType<typeof createUserClient>
      userId: string
    }
  }
}

/** Exige un JWT de Supabase válido en el header Authorization. */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null
  if (!token) return res.status(401).json({ error: 'No autenticado' })

  const client = createUserClient(token)
  const { data, error } = await client.auth.getUser()
  if (error || !data.user) return res.status(401).json({ error: 'Sesión inválida' })

  req.supabase = client
  req.userId = data.user.id
  next()
}

/** Además de estar autenticado, exige rol admin (según la tabla perfiles). */
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const { data, error } = await req.supabase.from('perfiles').select('rol').eq('id', req.userId).single()
  if (error || data?.rol !== 'admin') return res.status(403).json({ error: 'Requiere rol de administrador' })
  next()
}
