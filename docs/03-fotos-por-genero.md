# Foto femenina y masculina por traje

## 1. Migración pendiente en Supabase

Corré esto en el SQL Editor de tu proyecto Supabase:

```sql
alter table trajes
  add column imagen_url_femenina text,
  add column imagen_public_id_femenina text,
  add column imagen_url_masculina text,
  add column imagen_public_id_masculina text;

update trajes set
  imagen_url_femenina = imagen_url,
  imagen_public_id_femenina = imagen_public_id,
  imagen_url_masculina = imagen_url,
  imagen_public_id_masculina = imagen_public_id;

alter table trajes drop column imagen_url;
alter table trajes drop column imagen_public_id;
```

Esto crea las columnas nuevas, copia la foto que ya tenías cargada a ambas
(así ningún traje existente queda sin imagen), y borra las columnas viejas.

Avisame cuando la corras para verificarla igual que las anteriores.

## 2. Subir el código a GitHub

El commit ya está hecho localmente. Para subirlo (necesita tu login de
GitHub, por eso te toca correrlo a vos):

```
! git push
```

Si te pide login otra vez y se cuelga como las veces anteriores, avisame y
repetimos el método del Personal Access Token.

## 3. Qué esperar una vez desplegado

- **Vercel** va a redeployar solo apenas detecte el push a `main`.
- En **Trajes → Nuevo/Editar**: vas a ver dos campos, "Foto Femenina" y
  "Foto Masculina", cada uno con su propia vista previa.
- En el listado de **Trajes** (admin): cada tarjeta muestra ambas fotos
  lado a lado, etiquetadas.
- En **Retirar traje** e **Historial**: se muestra automáticamente la foto
  que corresponde al género de esa sección/retiro.

## Nota sobre trajes ya cargados

Como la migración copia la foto vieja a ambas columnas, tus trajes
existentes van a mostrar la misma imagen en ambas secciones hasta que
entres a editarlos y subas la foto correcta para cada género.
