-- Clasificación por género (hombre/mujer) en trajes, y FK de retiros.bailarin_id
-- apuntando a perfiles (en vez de auth.users) para poder mostrar el nombre del
-- bailarín en el historial del administrador vía embedding de PostgREST.

create type genero_traje as enum ('hombre', 'mujer');

-- se agrega con default temporal para no romper filas existentes, y se quita
-- el default después: a partir de ahora el campo es obligatorio en el form.
alter table trajes add column genero genero_traje not null default 'mujer';
alter table trajes alter column genero drop default;

alter table retiros drop constraint if exists retiros_bailarin_id_fkey;
alter table retiros
  add constraint retiros_bailarin_id_fkey
  foreign key (bailarin_id) references perfiles (id) on delete restrict;
