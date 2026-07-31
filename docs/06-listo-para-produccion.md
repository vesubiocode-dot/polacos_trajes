# Listo para producción: borrado de trajes, seguridad y responsive

## Qué se hizo

### 1. Eliminar trajes
- Botón 🗑 en cada tarjeta del inventario (admin) → modal de confirmación
  ("¿Estás seguro...?") → si confirmás, se borra el traje de la base y sus
  fotos de Cloudinary.
- Si el traje ya tiene retiros en el historial, no se puede borrar (para no
  romper la auditoría) — se muestra un mensaje claro en vez de un error feo.

### 2. Seguridad
- **Ya estaba bien** (verificado): las políticas de Supabase (RLS) ya
  impiden que un bailarín cree/edite/borre trajes aunque manipule los
  pedidos HTTP directamente — no depende de lo que muestre la pantalla.
  CORS ya estaba cerrado a tu dominio de Vercel. No hay riesgo de XSS ni de
  inyección SQL en el código actual.
- **Se cerró un agujero real**: los endpoints del backend (firma de subida
  a Cloudinary, sync a Sheets) no verificaban quién los llamaba — ahora
  exigen una sesión válida, y el de subida de fotos exige además rol admin.

### 3. Responsive
- Menú con hamburguesa en celulares (antes los links se apretaban todos en
  una fila).
- Contenedor central más ancho (`max-w-7xl`) para que en monitores grandes
  o TV no se estire todo de forma rara.
- Varias filas de contenido (historial, edición de partes/talles, carga de
  eventos) ahora se apilan en columna en pantallas chicas en vez de
  desbordar o superponerse.

## Lo que necesito que hagas

### A. Nuevas variables en Render (backend)

El backend ahora valida sesiones contra Supabase, necesita 2 variables más
(son valores públicos, no secretos — los mismos que ya tenés en Vercel):

1. Dashboard de Render → tu servicio → **Environment**
2. Agregá:
   - `SUPABASE_URL` → la misma URL que usás en `VITE_SUPABASE_URL`
   - `SUPABASE_ANON_KEY` → la misma clave que usás en `VITE_SUPABASE_ANON_KEY`
3. Guardá → Render redeploya solo

⚠️ **Importante**: sin estas dos variables el backend no arranca (se
suman a las que ya eran obligatorias). Cargalas antes de que Render intente
el redeploy automático del push de abajo, o el servicio va a quedar caído
hasta que las agregues.

### B. Subir el código a GitHub

Ya está commiteado localmente:

```
! git push
```

Si se cuelga pidiendo login (como siempre en este entorno), avisame y
repetimos el método del token.

### C. Nada que hacer en Supabase

No hay migración nueva esta vez — el borrado de trajes usa un permiso que
ya existía.

## Verificación

Avisame cuando tengas la variable en Render y el push hecho. Voy a:
1. Confirmar que el backend sigue respondiendo bien
2. Confirmar que los endpoints rechazan pedidos sin sesión
3. Pedirte que pruebes borrar un traje de prueba y que revises el menú
   hamburguesa en tu celular
