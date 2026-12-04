-- La tejedora ve solo el NOMBRE DE PILA del cliente de SUS pedidos (decisión de Jennifer, 4-dic-2026).
-- No puede leer la tabla clientes (RLS solo admin); esta función entrega únicamente la primera palabra del nombre.
-- Cerrada: sin anon ni PUBLIC; solo authenticated, y dentro solo filas de pedidos asignados a quien pregunta (o admin).
create or replace function public.crm_nombres_pila_pedidos(p_ids uuid[])
returns table (pedido_id uuid, nombre_pila text)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, nullif(split_part(btrim(c.nombre), ' ', 1), '')
  from public.pedidos p
  join public.clientes c on c.id = p.cliente_id
  where p.id = any(p_ids)
    and (p.tejedora_id = auth.uid() or public.crm_es_admin());
$$;
revoke all on function public.crm_nombres_pila_pedidos(uuid[]) from public, anon;
grant execute on function public.crm_nombres_pila_pedidos(uuid[]) to authenticated;
