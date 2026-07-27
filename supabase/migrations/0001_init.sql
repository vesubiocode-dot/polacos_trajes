-- Inventario de trajes: tablas base, triggers de stock y políticas RLS.
-- Pensado para staff interno autenticado (sin auto-registro público).

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Trajes
-- ---------------------------------------------------------------------------
create table trajes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  descripcion text,
  categoria text,
  imagen_url text,
  imagen_public_id text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Talles por traje (stock)
-- ---------------------------------------------------------------------------
create table traje_talles (
  id uuid primary key default gen_random_uuid(),
  traje_id uuid not null references trajes (id) on delete cascade,
  talle text not null,
  stock_total integer not null check (stock_total >= 0),
  stock_disponible integer not null check (stock_disponible >= 0),
  unique (traje_id, talle)
);

-- ---------------------------------------------------------------------------
-- Retiros (préstamos) de trajes
-- ---------------------------------------------------------------------------
create type estado_retiro as enum ('retirado', 'devuelto', 'atrasado');

create table retiros (
  id uuid primary key default gen_random_uuid(),
  traje_talle_id uuid not null references traje_talles (id) on delete restrict,
  persona_nombre text not null,
  persona_contacto text,
  fecha_retiro timestamptz not null default now(),
  fecha_devolucion_estimada date,
  fecha_devolucion_real timestamptz,
  estado estado_retiro not null default 'retirado',
  notas text,
  created_at timestamptz not null default now()
);

create index retiros_traje_talle_id_idx on retiros (traje_talle_id);
create index retiros_estado_idx on retiros (estado);

-- ---------------------------------------------------------------------------
-- Trigger: ajustar stock_disponible al registrar/devolver un retiro
-- ---------------------------------------------------------------------------
create function ajustar_stock_en_retiro() returns trigger as $$
begin
  if tg_op = 'INSERT' then
    if new.estado = 'retirado' then
      update traje_talles
      set stock_disponible = stock_disponible - 1
      where id = new.traje_talle_id and stock_disponible > 0;

      if not found then
        raise exception 'No hay stock disponible para este talle';
      end if;
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if old.estado = 'retirado' and new.estado in ('devuelto') then
      update traje_talles set stock_disponible = stock_disponible + 1 where id = new.traje_talle_id;
    elsif old.estado in ('devuelto') and new.estado = 'retirado' then
      update traje_talles
      set stock_disponible = stock_disponible - 1
      where id = new.traje_talle_id and stock_disponible > 0;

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
-- Row Level Security: solo usuarios autenticados (staff con cuenta creada
-- manualmente en Supabase Auth) pueden leer/escribir. Sin acceso público.
-- ---------------------------------------------------------------------------
alter table trajes enable row level security;
alter table traje_talles enable row level security;
alter table retiros enable row level security;

create policy "trajes_all_authenticated" on trajes
  for all to authenticated using (true) with check (true);

create policy "traje_talles_all_authenticated" on traje_talles
  for all to authenticated using (true) with check (true);

create policy "retiros_all_authenticated" on retiros
  for all to authenticated using (true) with check (true);
