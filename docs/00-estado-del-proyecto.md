# Trajes Polaca — Estado del proyecto (archivo de referencia)

Documento de referencia completo, pensado para que una futura sesión (o
una skill) pueda retomar el proyecto sin el historial de conversación
original. Generado el 2026-07-31.

## Qué es

App de gestión de inventario y retiro de trajes de un ballet. Dos roles
con experiencias completamente distintas:
- **Admin**: carga trajes, partes, talles/stock, eventos; ve historial
  completo y devoluciones; puede exportar a Google Sheets.
- **Bailarín**: elige su género (persiste en la sesión), navega el
  catálogo, retira piezas de un traje para un evento, ve su propio
  historial.

## Stack y despliegue

| Capa | Tecnología | Dónde vive |
|---|---|---|
| Frontend | React + Vite + TypeScript + Tailwind CSS v4 | Vercel — `frontend/` |
| Backend | Node + Express + TypeScript | Render — `backend/` |
| Base de datos | Supabase (Postgres + Auth + Realtime) | supabase.com |
| Imágenes | Cloudinary | — |
| Bitácora externa (opcional) | Google Sheets API | — |

- **Repo GitHub**: `https://github.com/vesubiocode-dot/polacos_trajes` (rama `main`)
- **Frontend en producción**: `https://polacos-trajes.vercel.app`
- **Backend en producción**: `https://trajes-polaca-backend.onrender.com`
- **Supabase project**: `ztgwfatlukloycftqtpx` (ver URL exacta en `frontend/.env.local`)

## Estructura del repo

```
trajes-polaca/
├── frontend/        # React + Vite, deploy en Vercel (root directory: frontend)
├── backend/         # Express, deploy en Render (root directory: backend)
├── supabase/
│   └── migrations/  # 0001 a 0011, se corren a mano en el SQL Editor de Supabase
└── docs/            # instrucciones paso a paso que le fui dejando al usuario
```

No hay CLI de Supabase vinculada — las migraciones se pegan manualmente en
el SQL Editor del dashboard, en orden numérico.

## Modelo de datos (Supabase)

- **`perfiles`** — `id` (= `auth.users.id`), `nombre`, `rol` (`admin` | `bailarin`). Se crea a mano por cada usuario después de darlo de alta en Auth.
- **`trajes`** — `nombre` + 3 pares de foto: `imagen_url_femenina`/`imagen_public_id_femenina`, `..._masculina`, `..._pareja`. Ya no tiene género propio.
- **`partes`** — pertenece a un `traje_id` y tiene su propio `genero` (`hombre`/`mujer`). Así un mismo traje tiene secciones independientes Femenino/Masculino.
- **`parte_talles`** — `talle`, `stock_total`, `stock_disponible`.
- **`eventos`** — catálogo **global** (nombre, fecha, notas), reutilizable en cualquier retiro. Admin los crea/borra en `/eventos`.
- **`retiros`** — cabecera: `traje_id`, `evento_id`, `bailarin_id` (FK a `perfiles.id`, no a `auth.users`), `estado` (`retirado`/`devuelto`), `fecha_devolucion_real`.
- **`retiro_items`** — un renglón por `parte_talle_id` retirado.
- **`auditoria`** — **inmutable**: se llena sola desde las funciones RPC, sin políticas de update/delete para nadie. Sobrevive aunque se borre el retiro original. Tiene `retiro_ref` (sin FK) para emparejar retiro+devolución al exportar.

### Funciones RPC clave

- `is_admin()` — security definer, evita recursión de RLS al chequear el rol propio.
- `registrar_retiro(p_traje_id, p_evento_id, p_parte_talle_ids[])` — transacción atómica: crea el retiro, descuenta stock de cada parte (aborta todo si falta stock de alguna), y deja un renglón en `auditoria`.
- `marcar_devuelto(p_retiro_id)` — solo admin: marca devuelto, repone stock de cada pieza, deja renglón en `auditoria`.

### Patrón de RLS

- `trajes` / `partes` / `parte_talles` / `eventos`: lectura para cualquier autenticado, escritura solo admin (`for all using (is_admin())`).
- `retiros` / `retiro_items`: solo `select` (propio o admin) + `delete` en `retiros` (admin, usado en "Devoluciones"). **No hay política de insert/update** — todo pasa por las funciones RPC (security definer), así el descuento de stock es siempre atómico.
- `auditoria`: solo `select` para admin. **Cero políticas de escritura** — inmutable de verdad, ni el admin puede alterarla desde la app o la API.
- `perfiles`: cada usuario lee el suyo, admin lee todos.

## Backend (Express)

Solo tiene 3 responsabilidades (todo el CRUD real de datos lo hace el
frontend directo contra Supabase con RLS):

1. `GET /api/uploads/signature` — firma subidas a Cloudinary (requiere sesión + rol admin).
2. `POST /api/uploads/delete` — borra imágenes de Cloudinary por `public_id` (requiere sesión + rol admin), usado al eliminar un traje.
3. `POST /api/sheets/append` — agrega una fila a Google Sheets (requiere sesión, cualquier rol — lo dispara tanto el bailarín al retirar como el admin al marcar devuelto). Responde 503 si Google no está configurado; falla en silencio desde el frontend (best-effort, la fuente de verdad es `auditoria`).

Middleware `requireAuth`/`requireAdmin` (`backend/src/middleware/auth.ts`)
valida el JWT de Supabase contra el propio proyecto (usando la anon key,
no la service role) y consulta `perfiles.rol` con RLS aplicando
normalmente.

## Frontend: rutas y contextos

- **`RoleRoute`** gatea rutas por rol; si no hay perfil asignado muestra un mensaje en vez de redirigir.
- **`AuthContext`** — sesión + perfil (nombre, rol).
- **`ThemeContext`** — modo claro (blanco/rojo) y modo "gold" (oscuro/dorado), toggle persistido en `localStorage`.
- **`GeneroContext`** — el género que elige el bailarín, persistido en `sessionStorage` (no se repregunta al navegar, se resetea al cerrar la pestaña).

Rutas admin: `/`, `/trajes`, `/trajes/nuevo`, `/trajes/:id`, `/eventos`, `/historial`
Rutas bailarín: `/retirar`, `/retirar/:id`, `/mi-historial`

### Flujo de fotos (3 por traje, con fallback)

`frontend/src/lib/foto.ts`:
- `fotoPorGenero(traje, genero)` — foto del género elegido; si falta, cae al otro género y después a la de pareja.
- `fotoCatalogo(traje, genero)` — para el listado del bailarín: la foto en pareja primero, si no hay usa `fotoPorGenero`.

### Stock en tiempo real

`RetirarTrajesPage` y `RetirarDetallePage` se suscriben a
`postgres_changes` de Supabase Realtime sobre `parte_talles` — si otro
bailarín confirma un retiro mientras alguien más está mirando la pantalla,
el número de disponibles baja solo, sin recargar. (Se descartó la opción
de "reservar" stock al seleccionar, antes de confirmar — decisión
consciente por complejidad/riesgo de stock trabado; ver conversación
original si se quiere reconsiderar.)

## Variables de entorno

### `backend/.env` (y las mismas en Render → Environment)
```
PORT=4000                          # Render lo asigna solo
CORS_ORIGIN=https://polacos-trajes.vercel.app
SUPABASE_URL=...
SUPABASE_ANON_KEY=...
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
GOOGLE_SERVICE_ACCOUNT_EMAIL=...   # opcional, Sheets ya activo
GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY=...
GOOGLE_SHEETS_SPREADSHEET_ID=...
GOOGLE_SHEETS_SHEET_NAME=bitacora  # debe coincidir EXACTO con el nombre de la pestaña
```

### `frontend/.env.local` (y las mismas en Vercel → Environment Variables)
```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
VITE_CLOUDINARY_CLOUD_NAME=...
VITE_API_BASE_URL=https://trajes-polaca-backend.onrender.com
VITE_GOOGLE_SHEET_URL=https://docs.google.com/spreadsheets/d/.../edit
```

## Cómo dar de alta un usuario nuevo

No hay registro público. Por cada persona:
1. Supabase Dashboard → Authentication → Users → Add user.
2. Copiar su UID.
3. SQL Editor: `insert into perfiles (id, nombre, rol) values ('UID', 'Nombre', 'admin' o 'bailarin');`

## Particularidades del entorno de desarrollo (para no perder tiempo de nuevo)

- **`git push` se cuelga siempre** en este entorno (Windows + Git Bash vía
  el harness) — Git Credential Manager no completa el login por navegador
  ni cachea la sesión. Solución que funcionó cada vez: generar un
  Personal Access Token en GitHub, `git remote set-url origin
  https://TOKEN@github.com/vesubiocode-dot/polacos_trajes.git`, `git
  push`, y enseguida `git remote set-url origin
  https://github.com/vesubiocode-dot/polacos_trajes.git` para sacar el
  token de la config. El usuario debe revocar el token después.
- **curl/git y SSL**: este entorno de red bloquea el chequeo de
  revocación de certificados de Windows (schannel). Para curl hace falta
  `--ssl-no-revoke`; para git, `-c http.schannelCheckRevoke=false` si
  hiciera falta (no siempre necesario para git, sí para curl).
- **Vercel necesita `frontend/vercel.json`** con un rewrite SPA
  (`{"rewrites":[{"source":"/(.*)","destination":"/index.html"}]}`) — sin
  eso, entrar directo a una sub-ruta (bookmark a `/login`, etc.) da 404.
- **Nombres de pestaña de Google Sheets con espacio** rompen la sintaxis
  A1 si no se citan con comillas simples — ya está arreglado en
  `sheets.route.ts` (cita el nombre siempre, tenga o no espacios).
- **Disco lleno**: `npm install googleapis` puede fallar por espacio;
  `npm cache clean --force` liberó ~1.3GB cuando pasó.

## Qué está pendiente / se podría mejorar

- Nada bloqueante conocido. Todo lo pedido hasta ahora está implementado
  y verificado en producción.
- Ideas que quedaron mencionadas pero no construidas:
  - Reserva de stock "en caliente" al seleccionar un talle (antes de
    confirmar) — se decidió no hacerla por complejidad; se optó por
    actualización en tiempo real sin reserva previa.
  - Mostrar quién retiró en el historial admin ya se agregó (nombre sin
    dominio de email).
