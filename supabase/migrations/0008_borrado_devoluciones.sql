-- Permite al administrador eliminar definitivamente un registro de retiro
-- (usado desde la sección "Devoluciones"). retiro_items se borra en cascada.
create policy "retiros_admin_delete" on retiros
  for delete to authenticated
  using (is_admin());
