# Desplegar Trajes Polaca: Backend (Render) + Frontend (Vercel)

Estado: código ya subido a GitHub en `https://github.com/vesubiocode-dot/polacos_trajes`.

Como el frontend necesita saber la URL del backend, desplegamos primero el
backend.

## 1. Backend → Render (gratis)

1. Andá a https://render.com → **Sign up** (podés usar tu cuenta de GitHub directamente)
2. **New +** → **Web Service**
3. Conectá el repo `vesubiocode-dot/polacos_trajes`
4. Configurá:
   - **Name**: `trajes-polaca-backend`
   - **Root Directory**: `backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Instance Type**: `Free`
5. En **Environment Variables**, cargá (los mismos valores que tenés en tu `backend/.env` local):
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
   - `CORS_ORIGIN` → por ahora poné `*` (lo corregimos en el paso 3)
   - *(Dejá afuera las variables de Google — están en pausa y son opcionales)*
6. **Create Web Service** → esperá a que termine el deploy (unos minutos) → copiá la URL que te da, algo como `https://trajes-polaca-backend.onrender.com`

⚠️ El plan free de Render "duerme" el servicio tras un rato sin uso — la
primera request después de estar inactivo tarda ~30-60 seg en responder.
Normal para pruebas, no es un error.

## 2. Frontend → Vercel

1. Andá a https://vercel.com → **Sign up** con GitHub
2. **Add New → Project** → importá el mismo repo
3. Configurá:
   - **Root Directory**: click en "Edit" → seleccioná `frontend`
   - Framework Preset: debería detectar **Vite** solo
   - Build/Output: quedan por default (`npm run build` / `dist`)
4. En **Environment Variables**, cargá (de tu `frontend/.env.local`):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_CLOUDINARY_CLOUD_NAME`
   - `VITE_API_BASE_URL` → la URL de Render del paso 1 (ej. `https://trajes-polaca-backend.onrender.com`)
5. **Deploy** → te da una URL final, algo como `https://polacos-trajes.vercel.app`

## 3. Volver a Render y ajustar CORS

- En Render → tu servicio → **Environment** → editá `CORS_ORIGIN` y poné la URL real de Vercel (ej. `https://polacos-trajes.vercel.app`, sin barra al final)
- Guardá → Render redeploya solo

## Al terminar

Pasame las dos URLs (Render y Vercel) para verificar que el login y la
subida de fotos funcionen bien online antes de la prueba final.
