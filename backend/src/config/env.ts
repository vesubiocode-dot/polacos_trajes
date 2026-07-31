import 'dotenv/config'

function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Falta la variable de entorno ${name}. Revisá backend/.env`)
  return value
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  supabase: {
    url: required('SUPABASE_URL'),
    anonKey: required('SUPABASE_ANON_KEY'),
  },
  cloudinary: {
    cloudName: required('CLOUDINARY_CLOUD_NAME'),
    apiKey: required('CLOUDINARY_API_KEY'),
    apiSecret: required('CLOUDINARY_API_SECRET'),
  },
  // Opcional: la integración con Google Sheets está en pausa. Si estas
  // variables no están configuradas, /api/sheets/append responde 503 en vez
  // de tirar abajo todo el servidor.
  google: {
    serviceAccountEmail: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ?? null,
    privateKey: process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, '\n') ?? null,
    spreadsheetId: process.env.GOOGLE_SHEETS_SPREADSHEET_ID ?? null,
    sheetName: process.env.GOOGLE_SHEETS_SHEET_NAME ?? 'Bitácora',
  },
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
}
