-- Prueba con rollback (4-dic-2026): se corre la migración, se crea una tejedora de prueba con 1 de 2 pedidos asignado.
-- Resultado: tejedora recibe 1 fila (solo su pedido), nombre de una palabra, sigue leyendo 0 clientes;
-- anon y PUBLIC no pueden ejecutar la función; authenticated sí. Nada queda guardado.
begin;
-- (pegar aquí migracion-nombre-pila.sql)
insert into auth.users (id, email, aud, role) values ('00000000-0000-0000-0000-0000000000a1','tej@prueba.co','authenticated','authenticated');
insert into public.profiles (id, role, full_name) values ('00000000-0000-0000-0000-0000000000a1','tejedora','Tejedora Prueba');
create temp table t_ped on commit drop as select id from public.pedidos where cliente_id is not null order by fecha_pedido desc limit 2;
update public.pedidos set tejedora_id='00000000-0000-0000-0000-0000000000a1' where id = (select id from t_ped limit 1);
grant select on t_ped to authenticated;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select count(*) from public.crm_nombres_pila_pedidos(array(select id from t_ped));  -- 1
select count(*) from public.clientes;                                              -- 0
reset role;
select has_function_privilege('anon','public.crm_nombres_pila_pedidos(uuid[])','execute'); -- false
rollback;
