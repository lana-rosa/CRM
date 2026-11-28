# Tema: Datos, integración con el ERP y seguridad (CRM - Chat 1)

## Alcance
Base de datos del CRM, su relación con la base del ERP, permisos (RLS) y seguridad de Supabase. Es el tema que **desbloquea a los demás**.

## Situación al 13-nov-2026
- El CRM tiene su propia base (`wcqdkccvtywiutzknskr`). Conteo real (13-nov): 23 clientes, 33 pedidos (último 11-nov), 39 pagos, 8 stock_items (todos ya copiados al ERP), 0 oportunidades. *(Una versión anterior decía 2 clientes y 1 pedido: eran estimaciones, no conteos.)*
- Ya enlazados en el ERP: 20/23 clientes (`terceros.crm_cliente_id`), 26/33 pedidos (`pedidos_canal_venta.referencia_crm_id`), 8/8 stock (`inventario_items.crm_stock_item_id`).
- Los clientes y ventas reales están en el ERP (`ngjoognzvehwjtpqwrqe`): `terceros` (49), `pedidos_canal_venta` (36), `pedidos_web` (17), `ventas_pos` (8), `ventas_academia`, `cuentas_clientes_web`, `carritos_abandonados` (12), `oportunidades_venta` (2), `movimientos_puntos_fidelizacion`, `resenas_web`.
- El ERP ya tiene campos pensados para enlazar con el CRM: `terceros.crm_cliente_id`, `pedidos_canal_venta.referencia_crm_id`.
- Hay una sincronización CRM → ERP con `pg_net` (`fn_trg_estado_pedido_a_erp`, `sync_stock_item_to_os`).

## Avisos de seguridad (base del CRM, 13-nov)
- ~~`fn_trg_estado_pedido_a_erp`, `handle_new_user`, `sync_stock_item_to_os` ejecutables por `anon`/`authenticated`~~ → cerrado el 13-nov.
- `crm_es_admin`: SECURITY DEFINER ejecutable por `authenticated` (puede ser intencional: revisar).
- ~~6 funciones sin `search_path` fijo~~ → cerrado el 13-nov (`search_path = public`).
- `pg_net` instalado en `public`.
- Protección de contraseñas filtradas apagada (la activa Sara en el panel de Supabase → Auth).
- ~~Verificar RLS por rol~~ → hecho el 13-nov. La prueba mostró que una tejedora SÍ leía los 23 clientes y 39 pagos y podía cambiarse a sí misma el rol a admin. Corregido.

## Fase 0: lo que se hizo (13-nov, migración `fase0_search_path_y_rls_por_rol`)
- `search_path = public` en las 6 funciones.
- `profiles`: `authenticated` solo puede actualizar `full_name` (no `role`); política `profiles_update_own` con `with check`.
- `clientes`, `clientes_casas`, `pagos`: solo administradora (`crm_es_admin()`).
- `pedidos`: administradora todo; tejedora solo SELECT/UPDATE de los suyos (`tejedora_id = auth.uid()`).
- `anon` sin acceso a ninguna tabla/vista del CRM.
- Sin cambios (ya estaban bien): `oportunidades`, `tareas`, `interacciones`, `fechas_especiales`, `plantillas_mensaje`, `fn_crm_*`.
- Probado con `do $$ … raise exception $$` y `request.jwt.claims`: tejedora ve 0 clientes/pagos/oportunidades/tareas/interacciones, 1 pedido (el suyo), no crea clientes ni pagos, no puede subirse a admin, sí cambia su nombre; admin ve 23 clientes, 39 pagos, 33 pedidos y usa `fn_crm_alertas/indicadores`; visitante sin sesión: sin acceso. Asesor de seguridad: ya no marca las 6 funciones; quedan `pg_net` en `public`, `crm_es_admin` (intencional: la usan las políticas) y contraseñas filtradas (la activa Sara).
- Efecto: la tejedora ve sus pedidos sin nombre de cliente (pedir a Chat 5 revisar la pantalla).
- Nota para la Fase 1: `admin-create-user` (Edge Function) crea usuarios con rol por metadata; sigue funcionando porque usa service role.

## Decisión de Sara (13-nov-2026): OPCIÓN A ✅
(Texto original de las opciones:)
**Opción A (recomendada):** mover el CRM a la base del ERP; el cliente es `terceros` y el CRM agrega encima sus tablas (interacciones, tareas, fechas, plantillas). Prospectos sin autorización de datos quedan como "contacto" hasta aceptar.
**Opción B:** mantener dos bases y sincronizarlas.
Cualquier cambio en la base del ERP se coordina antes con el Orquestador ERP.

## Acuerdos con el Orquestador ERP (13-nov-2026)
La opción A le parece bien al Orquestador ERP, con estas condiciones:
- El CRM **no escribe** en tablas del ERP (`terceros`, `pedidos_*`, `ventas_*`): solo lee, por vistas o RPC.
- Las tablas propias del CRM referencian `terceros.id`.
- Lo que el CRM necesite escribir en `terceros` va por una función RPC acordada con el ERP.
- Reglas del ERP: la lógica va en funciones RPC plpgsql `security definer` con RLS; **nunca** `DROP FUNCTION` ni `ALTER … DROP COLUMN` (se cuelgan por event triggers): se deja lo viejo y se revoca `execute`; probar con rollback (`do $$ … raise exception $$`) simulando el usuario con `set_config('request.jwt.claims', …)`; el Worker de Cloudflare no se puede editar; solo la administradora ve lo sensible; respetar `acepta_tratamiento_datos`.
- **Antes de cualquier cambio en la base del ERP, el SQL propuesto se le manda al Orquestador ERP**, que lo revisa con Sara. La misma base la usa la Web: también se avisa al Orquestador WEB.
- Dueños en el ERP: `terceros` de punto de venta = ERP Chat 1 Ventas; de pedidos = ERP Chat 2 Pedidos; `oportunidades_venta` sin dueño. Los cambios los asigna el Orquestador ERP.

## Puentes CRM → ERP (no tocar sin OK del Orquestador ERP)
- `fn_trg_estado_pedido_a_erp` (triggers `trg_estado_pedido_a_erp` y `trg_envio_pedido_a_erp` sobre `pedidos`): pg_net a la Edge Function del ERP `actualizar-pedido-desde-crm` con `x-puente-clave`. **Se deja como está** por ahora (13-nov).
- `sync_stock_item_to_os` (trigger sobre `stock_items`): usa la **service role del ERP** guardada en el Vault del CRM (`os_service_role_key`) para escribir `inventario_items`. 13-nov: **trigger desactivado** (la función se conserva). **Secreto `os_service_role_key` borrado del Vault del CRM el 13-nov** (lo confirmó Sara). Queda solo `erp_puente_secreto` (puente de estados). Rotar la clave: NO por ahora (lo planea el Orquestador ERP; podría romper el Worker de ventas antes de la apertura del 13-dic).
- 13-nov, migración `fase0_cerrar_funciones_trigger_y_apagar_sync_stock`: revocado `execute` a `public`, `anon` y `authenticated` en `fn_trg_estado_pedido_a_erp`, `handle_new_user` y `sync_stock_item_to_os`. Probado con rollback: el puente de estados sigue poniendo la solicitud en la cola de pg_net.

## Embudo único (acordado con el Orquestador WEB, 13-nov)
- Personaliza escribe en `oportunidades_venta` (ERP) con `crear_solicitud_personalizada_v2(...)` (abierta a anon a propósito). `depurar-fotos-referencia` borra las fotos de referencia a los 90 días.
- El embudo único será `oportunidades_venta`. **No cambiar su firma ni la tabla sin acordarlo con el Orquestador WEB** (y el ERP: tablero de Oportunidades).
- Puntos de fidelización: son del ERP.

## Pautas para el diseño de la Fase 1 (Orquestadores ERP y WEB, 13-nov)
- **Nombres:** tablas `crm_*` (`crm_interacciones`, `crm_tareas`, `crm_fechas_especiales`, `crm_plantillas_mensaje`, `crm_contactos`…), vistas `v_crm_*`, funciones `fn_crm_*`.
- **Embudo:** queda `oportunidades_venta` (ERP). La tabla `oportunidades` del CRM tiene 0 filas: no hay datos que migrar; los campos extra del CRM (posventa, motivo de pérdida, fecha deseada, vínculo con el pedido) van en una **tabla aparte `crm_oportunidades_detalle` (`oportunidad_id` → `oportunidades_venta.id`)**, no como columnas nuevas (acordado con ERP y avisado a WEB, 13-nov). Si una columna nueva fuera inevitable: nullable, sin default, y consultada antes.
- **Roles:** reutilizar `fn_rol_actual()` y `fn_es_tejedora()` del ERP en RLS y RPC. Lo sensible, solo administradora. Antes de diseñar, leer cómo se usan en `docs/migraciones/` del repo `lana-rosa/ERP` (adjúntalo en modo lectura con add_repo).
- **Funciones nuevas:** `security definer`, `set search_path = public`, `revoke execute … from public, anon`, `grant execute … to authenticated`, y adentro chequear `fn_rol_actual()`.
- **RLS** encendida en toda tabla `crm_*` desde el primer momento; sin acceso para `anon` ni `PUBLIC`; ninguna vista que exponga datos de la web a `anon`.
- **Ley 1581:** respetar `acepta_tratamiento_datos`; prospectos sin autorización van a `crm_contactos`, no a `terceros`.
- **Prohibido:** `DROP FUNCTION`, `ALTER … DROP COLUMN` (event triggers). Probar con `do $$ … raise exception $$` y `set_config('request.jwt.claims', …)`.
- **Después de cada migración:** asesor de seguridad con 0 errores nuevos.
- **Transición (ERP, 13-nov):** el CRM sigue en uso real; el puente pedido CRM → ERP debe seguir funcionando hasta que Sara pase al flujo nuevo; no se borra nada de la base del CRM sin que Sara lo confirme; la propuesta incluye plan de transición (fecha de corte, 3 clientes y 7 pedidos sin vínculo) y plan de vuelta atrás.
- **Entrega:** el SQL completo de la Fase 1 se le pasa al Orquestador CRM, que lo manda al Orquestador ERP y al WEB (lo revisa Web Chat 5) **antes de aplicarlo**.

## Respuesta del Orquestador ERP a la propuesta (13-nov)
- `oportunidades_venta` (política abierta a `authenticated`): confirmado; lo arregla Web Chat 5 con el Orquestador WEB. **Fuera de la Fase 1.**
- Permisos amplios de `anon` en tablas del ERP: los planea el Orquestador ERP.
- Ley 1581 (10 terceros sin constancia): el ERP se lo pasa a Sara para la abogada.
- **Pagos del CRM: NO se importan** (de acuerdo).
- La Fase 1 se presentó a Sara recomendando aprobar **con prueba con rollback contra la base REAL** antes de aplicar.
- **Casas — regla confirmada por ERP y WEB (13-nov):** Mercería = ítem `tipo='merceria'` **y** centro 01 Tienda; Crochet = `producto_terminado` + pedidos de canal sin ítem (personalizados); Academy = `ventas_academia` o centros 04/05/06; **Agenda = casa propia** (`pedidos_web_items.producto_id` NULL en pedido web; el nombre "Membresía Agenda" solo como apoyo); el Taller (03) nunca define casa (no mezclar inventario de Taller y Tienda). `pedidos_web_items.producto_id` = `inventario_items.id`. Toda la regla en una sola función (`fn_crm_casas_cliente`).
  **Hecho en la propuesta (13-nov):** `fn_crm_casas_cliente(tercero_id)` en `docs/fase1/propuesta.sql` (sección 8b), con pruebas en `docs/fase1/prueba-casas-local.sql`. Por pedido de Web Chat 5 **no lee nada de la web**; la parte web (Agenda) está aparte y probada en `docs/fase1/propuesta-web-pendiente.sql`, a la espera de la abogada (Ley 1581).

## Aplicación de la Fase 1 (Sara aprobó el 13-nov)
Orden acordado con ERP y WEB:
0. **Esperar** la migración 45 de la Web (cierra la política abierta de `oportunidades_venta` y otras) y la revisión del SQL por Web Chat 5.
1. Prueba con rollback contra la base REAL del ERP (lo ejecuta CRM Chat 1): un único bloque `do $$ … $$` que termina en `raise exception` con el resumen; `lock_timeout` corto. Rollback seguro (solo event triggers estándar de Supabase). Resultado al Orquestador CRM → ERP.
2. Si 0 fallas: `apply_migration` `fase1_crm_tablas_y_funciones`, asesor de seguridad (0 errores nuevos), repetir la prueba.
3. `fn_crm_promover_contacto` NO se aplica (comentada).
- **Ventanas prohibidas:** sábados 9 a. m.–7 p. m. y 12–13 de diciembre.

## Qué falta
- [x] Cerrar las funciones expuestas (13-nov).
- [x] Fijar `search_path` en las 6 funciones; revisar RLS por rol (13-nov).
- [x] Decisión A/B de Sara: **opción A** (13-nov).
- [x] Fase 1 **aplicada en el ERP el 14-nov-2026** (migración `20261114004646 fase1_crm_tablas_y_funciones`, versión sin web). Diseño y resultado en `docs/fase1/` (`propuesta.sql`, `LEEME.md` con el resultado en la sección 9). Objetos del ERP que usa el CRM: tablas `crm_contactos`, `crm_interacciones`, `crm_tareas`, `crm_fechas_especiales`, `crm_plantillas_mensaje`, `crm_oportunidades_detalle` (RLS solo administrador) y funciones `fn_crm_historial_compras`, `fn_crm_clientes_resumen`, `fn_crm_embudo`, `fn_crm_casas_cliente`; lee `terceros`, `pedidos_canal_venta`, `pedidos_canal_lineas`, `ventas_pos`, `ventas_pos_detalle`, `ventas_academia`, `oportunidades_venta`, `inventario_items`, `centros_costo`. Texto original de la tarea: proponer el SQL (tablas del CRM en la base del ERP referenciando `terceros.id`, vistas/RPC de solo lectura para historial de compras, RPC acordada para escribir en `terceros`, "contactos" sin autorización de datos).
- [ ] Migrar los 23 clientes, 33 pedidos y 39 pagos del CRM usando los vínculos que ya existen en el ERP (20 clientes y 26 pedidos ya vinculados); revisar uno por uno los 3 clientes y 7 pedidos sin vínculo. Informe y propuesta en `docs/fase1/LEEME.md`, sección 3.
- [ ] **Llenar `tercero_id` en el ERP** (16 de 26 pedidos ligados al CRM; 1 de 8 ventas POS; 0 de 1 de academia). Propuesta lista, **sin aplicar**, en `docs/fase1/propuesta-vinculo-pedidos.sql` (15-nov): solo los 16 pedidos con vínculo seguro por `crm_cliente_id` (el método reproduce 10 de 10 de los ya ligados), guardas todas-o-ninguna, conteos antes/después, vuelta atrás. Espera el go del ERP. Las ventas POS sin cliente son de mostrador y se dejan así; 2 pedidos de canal sin vínculo (PED-2026-00553 y 00562) los decide Sara.
- [ ] `fn_crm_promover_contacto` (única que escribiría en `terceros`): sigue comentada, a acordar con ERP Chat 1 Ventas.
- [ ] Parte web de las casas (Agenda): `docs/fase1/propuesta-web-pendiente.sql`, a la espera de la abogada.
- [ ] Cambiar el CRM para que se conecte a la base del ERP (después del OK).
- [ ] Diseño de la unificación (vistas de historial de compras por `tercero_id`, embudo único).

## 🟢 Texto de arranque para un chat NUEVO de este tema
```
TEMA: Datos e integración con el ERP (CRM - Chat 1). Soy la dueña, no programadora: responde en español, claro y sin tecnicismos.
Lee CLAUDE.md, docs/temas/datos-integracion-erp.md, docs/fase1/LEEME.md y mi bloque "Chat 1" en docs/PENDIENTES.md. No leas index.html completo.
Estado: Fase 0 (seguridad) cerrada y Fase 1 aplicada en el ERP el 14-nov (tablas crm_*, funciones fn_crm_*). El CRM viejo sigue oficial; no se borra nada sin mi OK.
Pendiente: go a docs/fase1/propuesta-vinculo-pedidos.sql (la coordina el Orquestador General con el ERP); mis decisiones: PED-2026-00553 y 00562, 3 clientes sin vínculo, corte 11-ene-2027, abogada.
Reglas: no toques la base ni las pantallas del ERP/Web sin pasar por el Orquestador General (session_01H2X8ga1Y8UMd7QfnSkEjLR); en el ERP un solo bloque do $$ con rollback, lock_timeout corto, nada sábados 9 a. m.–7 p. m. ni 12–13 dic.
Cada cambio: rama → PR → squash merge. Antes de decir "listo", pruébalo y dime qué probaste.
```
