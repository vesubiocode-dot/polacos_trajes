-- Reestructuración: los talles/stock pasan a asociarse a "partes" (componentes)
-- del traje en vez de al traje directamente. Se simplifica trajes (solo nombre
-- + foto) y se agrega el módulo de eventos.

-- ---------------------------------------------------------------------------
-- Simplificar trajes
-- ---------------------------------------------------------------------------
alter table trajes drop column if exists categoria;
alter table trajes drop column if exists descripcion;

-- ---------------------------------------------------------------------------
-- Retiros dependía de traje_talles; se recrea sobre parte_talles
-- ---------------------------------------------------------------------------
drop trigger if exists trg_ajustar_stock_en_retiro on retiros;
drop function if exists ajustar_stock_en_retiro();
drop table if exists retiros;
drop table if exists traje_talles;

-- ---------------------------------------------------------------------------
-- Partes (componentes) de cada traje: sombrero, pantalón, saco, etc.
-- ---------------------------------------------------------------------------
create table partes (
  id uuid primary key default gen_random_uuid(),
  traje_id uuid not null references trajes (id) on delete cascade,
  nombre text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Talles y stock por parte
-- ---------------------------------------------------------------------------
create table parte_talles (
  id uuid primary key default gen_random_uuid(),
  parte_id uuid not null references partes (id) on delete cascade,
  talle text not null,
  stock_total integer not null check (stock_total >= 0),
  stock_disponible integer not null check (stock_disponible >= 0),
  unique (parte_id, talle)
);

-- ---------------------------------------------------------------------------
-- Retiros (préstamos) de una parte/talle puntual
-- (el tipo estado_retiro ya existe desde la migración 0001)
-- ---------------------------------------------------------------------------
create table retiros (
  id uuid primary key default gen_random_uuid(),
  parte_talle_id uuid not null references parte_talles (id) on delete restrict,
  persona_nombre text not null,
  persona_contacto text,
  fecha_retiro timestamptz not null default now(),
  fecha_devolucion_estimada date,
  fecha_devolucion_real timestamptz,
  estado estado_retiro not null default 'retirado',
  notas text,
  created_at timestamptz not null default now()
);

create index retiros_parte_talle_id_idx on retiros (parte_talle_id);
create index retiros_estado_idx on retiros (estado);

create function ajustar_stock_en_retiro() returns trigger as $$
begin
  if tg_op = 'INSERT' then
    if new.estado = 'retirado' then
      update parte_talles
      set stock_disponible = stock_disponible - 1
      where id = new.parte_talle_id and stock_disponible > 0;

      if not found then
        raise exception 'No hay stock disponible para este talle';
      end if;
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if old.estado = 'retirado' and new.estado = 'devuelto' then
      update parte_talles set stock_disponible = stock_disponible + 1 where id = new.parte_talle_id;
    elsif old.estado = 'devuelto' and new.estado = 'retirado' then
      update parte_talles
      set stock_disponible = stock_disponible - 1
      where id = new.parte_talle_id and stock_disponible > 0;

      if not found then
        raise exception 'No hay stock disponible para este talle';
      end if;
    end if;
    return new;
  end if;

  return null;
end;
$$ language plpgsql;

create trigger trg_ajustar_stock_en_retiro
  after insert or update of estado on retiros
  for each row execute function ajustar_stock_en_retiro();

-- ---------------------------------------------------------------------------
-- Eventos relacionados con la gestión de trajes
-- ---------------------------------------------------------------------------
create table eventos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  fecha date,
  notas text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- RLS: mismo criterio que el resto (solo staff autenticado)
-- ---------------------------------------------------------------------------
alter table partes enable row level security;
alter table parte_talles enable row level security;
alter table retiros enable row level security;
alter table eventos enable row level security;

create policy "partes_all_authenticated" on partes
  for all to authenticated using (true) with check (true);

create policy "parte_talles_all_authenticated" on parte_talles
  for all to authenticated using (true) with check (true);

create policy "retiros_all_authenticated" on retiros
  for all to authenticated using (true) with check (true);

create policy "eventos_all_authenticated" on eventos
  for all to authenticated using (true) with check (true);
