-- Los eventos dejan de ser un módulo global y pasan a asociarse a un traje
-- puntual (se gestionan desde el formulario de edición de ese traje).

drop table if exists eventos;

create table eventos (
  id uuid primary key default gen_random_uuid(),
  traje_id uuid not null references trajes (id) on delete cascade,
  nombre text not null,
  fecha date,
  notas text,
  created_at timestamptz not null default now()
);

create index eventos_traje_id_idx on eventos (traje_id);

alter table eventos enable row level security;

create policy "eventos_all_authenticated" on eventos
  for all to authenticated using (true) with check (true);
