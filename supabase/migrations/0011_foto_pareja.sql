-- Tercera foto por traje: "en pareja / conjunto", usada como vista previa
-- por defecto en el catálogo del bailarín antes de elegir género.

alter table trajes
  add column imagen_url_pareja text,
  add column imagen_public_id_pareja text;
