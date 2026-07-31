import { createClient } from '@supabase/supabase-js'
import { env } from './env.js'

/** Cliente "impersonando" al usuario dueño del token: las consultas quedan
 * sujetas a las mismas políticas RLS que verían desde el frontend. */
export function createUserClient(accessToken: string) {
  return createClient(env.supabase.url, env.supabase.anonKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false },
  })
}
