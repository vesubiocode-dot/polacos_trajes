-- Habilita actualizaciones en tiempo real sobre parte_talles: cuando alguien
-- confirma un retiro (o una devolución), todos los bailarines con la pantalla
-- de retiro abierta ven el stock_disponible actualizarse al instante, sin
-- necesidad de recargar la página.

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'parte_talles'
  ) then
    alter publication supabase_realtime add table parte_talles;
  end if;
end $$;
