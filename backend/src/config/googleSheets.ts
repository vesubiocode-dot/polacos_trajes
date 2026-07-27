import { google } from 'googleapis'
import { env } from './env.js'

export function getSheetsClient() {
  if (!env.google.serviceAccountEmail || !env.google.privateKey) return null

  const auth = new google.auth.JWT({
    email: env.google.serviceAccountEmail,
    key: env.google.privateKey,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  })

  return google.sheets({ version: 'v4', auth })
}
