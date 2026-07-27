-- Cada traje pasa a tener dos fotos independientes (una por sección de
-- género), en vez de una sola foto compartida.

alter table trajes
  add column imagen_url_femenina text,
  add column imagen_public_id_femenina text,
  add column imagen_url_masculina text,
  add column imagen_public_id_masculina text;

-- Migrar datos existentes: la foto vieja se copia a ambas columnas nuevas
-- para no dejar trajes sin imagen.
update trajes set
  imagen_url_femenina = imagen_url,
  imagen_public_id_femenina = imagen_public_id,
  imagen_url_masculina = imagen_url,
  imagen_public_id_masculina = imagen_public_id;

alter table trajes drop column imagen_url;
alter table trajes drop column imagen_public_id;
