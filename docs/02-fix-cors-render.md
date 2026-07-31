# Restringir CORS del backend a tu dominio real

Ahora mismo el backend en Render acepta pedidos desde cualquier sitio web
(`CORS_ORIGIN=*`). Vamos a limitarlo a que solo tu frontend pueda usarlo.

## Pasos

1. Andá a https://dashboard.render.com
2. Entrá a tu servicio `trajes-polaca-backend`
3. Pestaña **Environment**
4. Editá la variable `CORS_ORIGIN` y cambiá el valor de `*` a:
   ```
   https://polacos-trajes.vercel.app
   ```
   (sin barra `/` al final)
5. Guardá los cambios → Render va a redeployar el servicio solo (tarda 1-2 minutos)

## Verificación

Cuando termine el redeploy, avisame y confirmo que:
- Tu frontend sigue pudiendo llamar al backend con normalidad
- Un pedido desde cualquier otro origen ya no está permitido
