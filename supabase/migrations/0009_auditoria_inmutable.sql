-- Bitácora histórica inmutable: se escribe sola desde registrar_retiro() y
-- marcar_devuelto() (funciones security definer). No tiene políticas de
-- insert/update/delete para el rol authenticated, así que ni el admin puede
-- alterarla o borrarla desde la app o la API — es un respaldo permanente,
-- independiente de lo que pase después con la fila en `retiros` (aunque el
-- admin la elimine de "Devoluciones", la auditoría queda intacta).

create table auditoria (
  id uuid primary key default gen_random_uuid(),
  retiro_ref uuid not null, -- vincula retiro+devolución para el export, sin FK (no debe romperse si se borra el retiro original)
  tipo text not null check (tipo in ('retiro', 'devolucion')),
  fecha timestamptz not null default now(),
  usuario_nombre text not null,
  traje_nombre text not null,
  piezas_talles text not null,
  evento_nombre text,
  observaciones text,
  created_at timestamptz not null default now()
);

create index auditoria_retiro_ref_idx on auditoria (retiro_ref);

alter table auditoria enable row level security;

-- Solo lectura para el admin (para exportar). Sin políticas de insert/update
-- /delete: quedan denegadas por default con RLS activado.
create policy "auditoria_admin_select" on auditoria
  for select to authenticated
  using (is_admin());

-- ---------------------------------------------------------------------------
-- registrar_retiro(): además de lo que ya hacía, deja un renglón en auditoria
-- ---------------------------------------------------------------------------
create or replace function registrar_retiro(p_traje_id uuid, p_evento_id uuid, p_parte_talle_ids uuid[])
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare
  v_retiro_id uuid;
  v_item uuid;
  v_usuario_nombre text;
  v_traje_nombre text;
  v_evento_nombre text;
  v_piezas text;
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

  select nombre into v_usuario_nombre from perfiles where id = auth.uid();
  select nombre into v_traje_nombre from trajes where id = p_traje_id;
  select nombre into v_evento_nombre from eventos where id = p_evento_id;

  select string_agg(pa.nombre || ' - Talle: ' || pt.talle, ' · ')
  into v_piezas
  from retiro_items ri
  join parte_talles pt on pt.id = ri.parte_talle_id
  join partes pa on pa.id = pt.parte_id
  where ri.retiro_id = v_retiro_id;

  insert into auditoria (retiro_ref, tipo, usuario_nombre, traje_nombre, piezas_talles, evento_nombre)
  values (v_retiro_id, 'retiro', v_usuario_nombre, v_traje_nombre, v_piezas, v_evento_nombre);

  return v_retiro_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- marcar_devuelto(): además de lo que ya hacía, deja un renglón en auditoria
-- ---------------------------------------------------------------------------
create or replace function marcar_devuelto(p_retiro_id uuid) returns void
language plpgsql security definer
set search_path = public
as $$
declare
  v_item record;
  v_usuario_nombre text;
  v_traje_nombre text;
  v_piezas text;
begin
  if not is_admin() then
    raise exception 'Solo un administrador puede registrar una devolución';
  end if;

  update retiros
  set estado = 'devuelto', fecha_devolucion_real = now()
  where id = p_retiro_id and estado = 'retirado';

  if not found then
    raise exception 'El retiro no existe o ya estaba devuelto';
  end if;

  for v_item in select parte_talle_id from retiro_items where retiro_id = p_retiro_id loop
    update parte_talles set stock_disponible = stock_disponible + 1 where id = v_item.parte_talle_id;
  end loop;

  select p.nombre, t.nombre
  into v_usuario_nombre, v_traje_nombre
  from retiros r
  join perfiles p on p.id = r.bailarin_id
  join trajes t on t.id = r.traje_id
  where r.id = p_retiro_id;

  select string_agg(pa.nombre || ' - Talle: ' || pt.talle, ' · ')
  into v_piezas
  from retiro_items ri
  join parte_talles pt on pt.id = ri.parte_talle_id
  join partes pa on pa.id = pt.parte_id
  where ri.retiro_id = p_retiro_id;

  insert into auditoria (retiro_ref, tipo, usuario_nombre, traje_nombre, piezas_talles, observaciones)
  values (p_retiro_id, 'devolucion', v_usuario_nombre, v_traje_nombre, v_piezas, 'Devuelto completo');
end;
$$;
