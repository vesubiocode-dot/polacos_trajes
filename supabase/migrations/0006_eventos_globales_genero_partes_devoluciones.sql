-- 1) Eventos pasan a ser un catálogo global y reutilizable (ya no atados a
--    un traje puntual).
-- 2) El género deja de ser un atributo del traje: ahora cada "parte" declara
--    a qué género pertenece, así un mismo traje puede tener secciones
--    independientes Femenino/Masculino con sus propias piezas/talles/stock.
-- 3) Devoluciones: nueva función marcar_devuelto() que cambia el estado del
--    retiro y repone el stock de cada pieza, todo en una transacción.

alter table eventos drop column traje_id;

alter table trajes drop column genero;

alter table partes add column genero genero_traje not null default 'mujer';
alter table partes alter column genero drop default;

create function marcar_devuelto(p_retiro_id uuid) returns void
language plpgsql security definer
set search_path = public
as $$
declare
  v_item record;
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
end;
$$;

grant execute on function marcar_devuelto(uuid) to authenticated;
