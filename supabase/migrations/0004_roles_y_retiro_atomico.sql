-- Roles diferenciados (admin / bailarín) y flujo de auto-retiro del bailarín.
--
-- Cambios de fondo:
--  * Nueva tabla `perfiles` (1 fila por usuario de auth.users) con su rol.
--  * Lectura de trajes/partes/parte_talles/eventos abierta a cualquier staff
--    autenticado; la escritura queda exclusiva del administrador.
--  * `retiros` pasa a ser una cabecera (traje + evento + bailarín) con
--    múltiples `retiro_items` (una fila por parte/talle retirado).
--  * Todo el alta de un retiro se hace a través de la función
--    `registrar_retiro(...)`, que corre en una única transacción: si falta
--    stock para cualquiera de las partes elegidas, se aborta todo el retiro.

-- ---------------------------------------------------------------------------
-- Perfiles y helper de rol
-- ---------------------------------------------------------------------------
create type rol_usuario as enum ('admin', 'bailarin');

create table perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null,
  rol rol_usuario not null default 'bailarin',
  created_at timestamptz not null default now()
);

alter table perfiles enable row level security;

-- security definer: evita recursión de RLS al consultar el propio rol
create function is_admin() returns boolean
language sql security definer stable
set search_path = public
as $$
  select exists (select 1 from perfiles where id = auth.uid() and rol = 'admin');
$$;

create policy "perfiles_select" on perfiles
  for select to authenticated using (id = auth.uid() or is_admin());

create policy "perfiles_admin_write" on perfiles
  for all to authenticated using (is_admin()) with check (is_admin());

-- ---------------------------------------------------------------------------
-- Trajes / partes / parte_talles / eventos: lectura para cualquier staff
-- autenticado, escritura exclusiva del administrador.
-- ---------------------------------------------------------------------------
drop policy if exists "trajes_all_authenticated" on trajes;
create policy "trajes_select" on trajes for select to authenticated using (true);
create policy "trajes_admin_write" on trajes for all to authenticated using (is_admin()) with check (is_admin());

drop policy if exists "partes_all_authenticated" on partes;
create policy "partes_select" on partes for select to authenticated using (true);
create policy "partes_admin_write" on partes for all to authenticated using (is_admin()) with check (is_admin());

drop policy if exists "parte_talles_all_authenticated" on parte_talles;
create policy "parte_talles_select" on parte_talles for select to authenticated using (true);
create policy "parte_talles_admin_write" on parte_talles for all to authenticated using (is_admin()) with check (is_admin());

drop policy if exists "eventos_all_authenticated" on eventos;
create policy "eventos_select" on eventos for select to authenticated using (true);
create policy "eventos_admin_write" on eventos for all to authenticated using (is_admin()) with check (is_admin());

-- ---------------------------------------------------------------------------
-- Retiros: cabecera (traje + evento + bailarín) + items (parte/talle)
-- ---------------------------------------------------------------------------
drop table if exists retiros;

create table retiros (
  id uuid primary key default gen_random_uuid(),
  traje_id uuid not null references trajes (id) on delete restrict,
  evento_id uuid not null references eventos (id) on delete restrict,
  bailarin_id uuid not null references auth.users (id) on delete restrict,
  fecha_retiro timestamptz not null default now(),
  estado estado_retiro not null default 'retirado',
  fecha_devolucion_real timestamptz,
  notas text,
  created_at timestamptz not null default now()
);

create table retiro_items (
  id uuid primary key default gen_random_uuid(),
  retiro_id uuid not null references retiros (id) on delete cascade,
  parte_talle_id uuid not null references parte_talles (id) on delete restrict,
  created_at timestamptz not null default now()
);

create index retiros_traje_id_idx on retiros (traje_id);
create index retiros_bailarin_id_idx on retiros (bailarin_id);
create index retiro_items_retiro_id_idx on retiro_items (retiro_id);

alter table retiros enable row level security;
alter table retiro_items enable row level security;

-- Solo lectura vía RLS: toda escritura pasa por registrar_retiro() (security
-- definer), así el descuento de stock y el alta del retiro son atómicos.
create policy "retiros_select" on retiros
  for select to authenticated
  using (is_admin() or bailarin_id = auth.uid());

create policy "retiro_items_select" on retiro_items
  for select to authenticated
  using (is_admin() or exists (select 1 from retiros r where r.id = retiro_id and r.bailarin_id = auth.uid()));

-- ---------------------------------------------------------------------------
-- Alta atómica de un retiro: crea la cabecera, descuenta stock de cada parte
-- elegida y crea sus items. Si falta stock de alguna, se aborta todo (rollback).
-- ---------------------------------------------------------------------------
create function registrar_retiro(p_traje_id uuid, p_evento_id uuid, p_parte_talle_ids uuid[])
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare
  v_retiro_id uuid;
  v_item uuid;
begin
  if p_parte_talle_ids is null or array_length(p_parte_talle_ids, 1) is null then
    raise exception 'Debés seleccionar al menos una parte para retirar';
  end if;

  insert into retiros (traje_id, evento_id, bailarin_id)
  values (p_traje_id, p_evento_id, auth.uid())
  returning id into v_retiro_id;

  foreach v_item in array p_parte_talle_ids loop
    update parte_talles
    set stock_disponible = stock_disponible - 1
    where id = v_item and stock_disponible > 0;

    if not found then
      raise exception 'No hay stock disponible para una de las partes seleccionadas';
    end if;

    insert into retiro_items (retiro_id, parte_talle_id) values (v_retiro_id, v_item);
  end loop;

  return v_retiro_id;
end;
$$;

grant execute on function registrar_retiro(uuid, uuid, uuid[]) to authenticated;
