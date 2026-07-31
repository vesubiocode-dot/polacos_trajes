# Tercera foto: "en pareja / conjunto"

## 1. Migración pendiente en Supabase

Corré esto en el SQL Editor:

```sql
alter table trajes
  add column imagen_url_pareja text,
  add column imagen_public_id_pareja text;
```

Avisame cuando la corras para verificarla.

## 2. Subir el código a GitHub

Ya está commiteado localmente. Para subirlo:

```
! git push
```

Si se cuelga pidiendo login (como las veces anteriores), avisame y
repetimos el método del Personal Access Token.

## 3. Qué esperar una vez desplegado

- **Trajes → Nuevo/Editar** (admin): ahora hay tres campos de foto —
  Femenina, Masculina, y **Foto en Pareja / Conjunto**.
- **Inventario de trajes** (admin): cada tarjeta muestra las tres fotos
  etiquetadas.
- **Retirar traje** (bailarín): el listado de trajes ahora muestra primero
  la foto en pareja (si existe); al entrar al detalle de un traje, pasa a
  mostrar la foto del género que ya elegiste.
- **Fallback**: si a un traje le falta alguna foto, se muestra la que sí
  tenga cargada (nunca queda un espacio vacío mientras haya al menos una
  imagen).
