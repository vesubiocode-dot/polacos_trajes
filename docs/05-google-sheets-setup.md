# Activar Google Sheets (bitácora permanente en vivo)

El código ya está listo (lo construimos y lo dejamos en pausa): cada vez
que un bailarín retira o el admin marca una devolución, la app intenta
agregar una fila a una planilla de Google Sheets. Es "best-effort" — si
falla, no rompe nada, la tabla `auditoria` en Supabase sigue siendo la
fuente de verdad permanente.

Lo único que falta es la configuración de Google Cloud y cargar las
variables de entorno. Paso a paso:

## 1. Crear proyecto y habilitar la API

1. Andá a https://console.cloud.google.com
2. Creá un proyecto nuevo (o usá uno existente) — ej. "trajes-polaca"
3. Menú ☰ → **APIs y servicios → Biblioteca** → buscá **"Google Sheets API"** → **Habilitar**

## 2. Crear la Service Account

1. Menú ☰ → **APIs y servicios → Credenciales** → **Crear credenciales → Cuenta de servicio**
2. Nombre: `trajes-polaca-sheets` → Crear y continuar → Listo (no hace falta asignarle roles de proyecto)

## 3. Generar la clave

1. Entrá a la cuenta de servicio recién creada → pestaña **Claves** → **Agregar clave → Crear clave nueva → JSON**
2. Se descarga un archivo `.json`. Abrilo con un editor de texto — vas a necesitar dos campos: `client_email` y `private_key`

## 4. Crear la planilla y compartirla

1. Creá una Google Sheet nueva para la bitácora
2. En la primera fila, agregá estos encabezados (una columna por celda):
   ```
   Tipo | Fecha y hora | Usuario | Traje | Piezas y talles | Evento | Observaciones
   ```
3. **Compartir** → pegá el `client_email` de la cuenta de servicio (algo como `trajes-polaca-sheets@tu-proyecto.iam.gserviceaccount.com`) → dale permiso de **Editor**
4. Copiá el ID de la planilla desde la URL: `https://docs.google.com/spreadsheets/d/`**`ESTE-ES-EL-ID`**`/edit`

## 5. Qué necesito que me facilites (o cargues vos directamente)

Preferí cargarlas vos mismo directamente en los paneles — es más seguro
que pasarlas por el chat. Te digo exactamente dónde:

### En Render (backend, ya desplegado)
1. https://dashboard.render.com → tu servicio `trajes-polaca-backend` → **Environment**
2. Agregá estas 4 variables:
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL` → el `client_email` del JSON
   - `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` → el `private_key` del JSON (pegalo tal cual, con los `\n` incluidos)
   - `GOOGLE_SHEETS_SPREADSHEET_ID` → el ID que copiaste en el paso 4
   - `GOOGLE_SHEETS_SHEET_NAME` → `Bitácora` (o el nombre que le hayas puesto a la hoja/pestaña)
3. Guardá → Render redeploya solo

### En Vercel (frontend, ya desplegado)
1. Tu proyecto → **Settings → Environment Variables**
2. Agregá:
   - `VITE_GOOGLE_SHEET_URL` → `https://docs.google.com/spreadsheets/d/EL-MISMO-ID/edit`
3. Con una env var nueva, Vercel necesita un **redeploy manual**: Deployments → los tres puntos del último deploy → **Redeploy**

## 6. Verificación

Avisame cuando tengas las variables cargadas en ambos lados y el redeploy
hecho. Voy a:
- Confirmar que el backend ya no devuelve el error "no configurado"
- Pedirte que hagas un retiro de prueba y revisemos juntos que la fila
  aparezca en la planilla
