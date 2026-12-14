# Pendientes del CRM

Cada chat marca aquí lo que cierra y anota lo que ve de otros temas.

## Decisiones de Sara
- [x] Unificar el CRM en la base del ERP: **opción A** (13-nov).
- [x] Borrado del Vault del CRM el secreto `os_service_role_key` (13-nov, lo confirmó Sara).
- [ ] Activar en Supabase (proyecto Lana Rosa CRM) → Authentication → protección de contraseñas filtradas.

## 🟢 Chat 1 (Datos e integración con el ERP): abiertos y quién decide (28-nov-2026)
Hecho: Fase 0 de seguridad; Fase 1 **aplicada en el ERP el 14-nov**. Nada en curso. Detalle en `docs/fase1/LEEME.md`.
- [x] (14-dic, **aplicada** por «CRM - Plan de mejoras por etapas» con el sí de Jennifer y el go del Orquestador General/ERP; migración `crm_vinculo_tercero_16_pedidos`: prueba con reversa 0 fallas, luego 16/16 con su tercero, con cliente 25→41, sin cliente 19→3, total 44 igual, huella igual; asesor de seguridad 0 ERROR) **Go a `docs/fase1/propuesta-vinculo-pedidos.sql`** (llena `tercero_id` en 16 pedidos del ERP).
- [ ] **PED-2026-00553 (02-nov, tortuga), PED-2026-00562 (11-nov, Ned) y PED-2026-00589 (23-nov, hámster; nuevo, Instagram)**: ¿quién es el cliente? Se buscan en WhatsApp/Instagram; «consumidor final» solo si no se sabe (ese tercero no existe hoy en el ERP). Decide: **Jennifer** (se le pregunta uno a la vez).
- [ ] **3 clientes del CRM sin vínculo** (uno con el correo del negocio, uno vacío, una clienta real del 12-nov): pasar a `terceros` o `crm_contactos`, o dejar. Decide: **la dueña**.
- [ ] **Fecha de corte al ERP** (propuesta 11-ene-2027; el CRM viejo sigue oficial y no se borra nada). Decide: **la dueña**.
- [ ] **Preguntas a la abogada (Ley 1581)**, `docs/fase1/LEEME.md` sección 6: datos web en el CRM (activa `propuesta-web-pendiente.sql` y la casa Agenda), prospectos sin autorización, 10 terceros sin constancia. Las lleva **la dueña**.
- [ ] **Protección de contraseñas filtradas** en Supabase (proyecto CRM → Authentication). Hace: **la dueña**.
- [ ] `fn_crm_promover_contacto` (escribiría en `terceros`): sigue comentada; se acuerda con **ERP Chat 1 Ventas**.
- [ ] Pantallas del CRM que usen `fn_crm_*`: **Chats 2, 3 y 5**, tras el corte.

## 🟢 Chat 3 (Embudo y seguimiento): abiertos y quién decide (28-nov-2026)
Hecho: código muerto de `crearPedidoDesdeOportunidad` quitado (13-nov); propuesta de embudo único en `docs/temas/embudo-seguimiento.md` (solo documento; la pantalla no se ha tocado). Nada en curso.
- [ ] **Cuántos días sin respuesta para dar una cotización por perdida** (propuesta 15). Decide: **la dueña**.
- [ ] **Cuántos días sin contacto para dar una oportunidad por dormida** (propuesta 10). Decide: **la dueña**.
- [ ] **¿Las etapas Anticipo → Entregado se mueven solas desde el ERP** (en vez de arrastrar tarjetas)? Decide: **la dueña**.
- [ ] **Ajustar la propuesta a lo ya aplicado:** `crm_oportunidades_detalle` y `fn_crm_embudo` existen desde el 14-nov (Fase 1); revisarlos (solo lectura) y cambiar la pantalla del embudo para usarlos, tras el corte. Lo hace **Chat 3**; el corte lo decide **la dueña** (propuesta 11-ene-2027).
- [ ] **Confirmar si `pedidos_canal_venta.referencia_crm_id` puede apuntar a `oportunidades_venta`.** Decide: **Orquestador General con ERP Chat 1 Ventas / Chat 2 Pedidos**.
- [ ] **Automatizaciones desde la web** (Personaliza → oportunidad y tarea; carrito abandonado): carrito en espera hasta que la abogada apruebe la finalidad (Ley 1581). Decide: **la abogada / la dueña**; dueños web: Web Chat 4 (Personaliza) y Web Chat 5 (datos).
- [ ] **Fotos de referencia en la tarjeta:** solo con el consentimiento de fotos de la web. Decide: **Web Chat 4**.

## Fase 1: llevar el CRM a la base del ERP (Chat 1)
- [x] Diseño: SQL y explicación en `docs/fase1/` (13-nov). Probado en Postgres local con tablas de mentira: 31 comprobaciones, 0 fallas.
- [x] Revisión del Orquestador ERP (confirmó los 4 detalles de `docs/fase1/LEEME.md` 1b y que la parte web quede fuera) y OK de Sara a la Fase 1 (13-nov). Falta el OK del Orquestador WEB / Web Chat 5 si lo requiere.
- [x] **Fase 1 aplicada en el ERP el 14-nov** (migración `20261114004646 fase1_crm_tablas_y_funciones`; `propuesta.sql` de `f25ed54`, sin web). Prueba previa con rollback 31/31; asesor de seguridad 392→396 hallazgos, 0 ERROR (los 4 nuevos son las 4 funciones de lectura ejecutables por `authenticated`, esperado); rendimiento 560→571 (11 `unused_index` INFO en tablas vacías); prueba sobre lo aplicado 31/31. Detalle en `docs/fase1/LEEME.md`, sección 9.
- [x] Reglas que se siguieron en el paso 1 (OK técnico del ERP, 13-nov): un solo bloque `do $$ … $$` que termina en `raise exception`, `lock_timeout` corto, horarios prohibidos (sábados 9 a. m.–7 p. m. y 12–13 de diciembre), resultado al ERP antes de aplicar. Siguen valiendo para cualquier cambio futuro en el ERP.
- [ ] Decisión de Sara: los 3 clientes sin vínculo y el corte propuesto (11-ene-2027). Ver `docs/fase1/LEEME.md`.
- [ ] Preguntas a la abogada (Ley 1581): `docs/fase1/LEEME.md`, sección 6.
- [ ] **Llenar `tercero_id` en el ERP:** propuesta lista en `docs/fase1/propuesta-vinculo-pedidos.sql` (15-nov; `LEEME.md` sección 10): solo 16 pedidos con vínculo CRM, guardas "todas o ninguna", conteos antes/después, vuelta atrás. Probada en local (22/22). **NO aplicada: espera el go del Orquestador ERP (con ERP Chat 2 Pedidos) y de Sara.** Las 7 ventas POS sin cliente (mostrador) se dejan así; los 2 pedidos de canal sin vínculo (PED-2026-00553 y PED-2026-00562) los decide Sara.
- [ ] Cambiar las pantallas del CRM para usar `fn_crm_clientes_resumen`, `fn_crm_historial_compras`, `fn_crm_embudo` y `fn_crm_casas_cliente` (temas de los otros chats; el CRM actual sigue siendo el oficial hasta el corte propuesto del 11-ene-2027).

## Fase 0: seguridad y limpieza (no depende de la decisión)
- [x] Orquestador: cerrar funciones expuestas y apagar la copia de stock al ERP (13-nov).
- [x] Chat 1: `search_path` fijado en las 6 funciones y RLS por rol (13-nov, migración `fase0_search_path_y_rls_por_rol`). Probado con rollback.
- [x] (4-dic: Jennifer decidió **nombre de pila**; función `crm_nombres_pila_pedidos` + `completarNombresPila` en Pedidos, Inicio y Entregas) Para otro chat (Chat 5, pantallas): la tejedora ya no puede leer `clientes`; en su lista de pedidos el nombre del cliente sale vacío. Revisar que la pantalla lo muestre bien (ej. «—») y que no dé error. **Decide:** Sara (qué ve la tejedora del cliente: dato personal); lo hace el Chat 5.
- [x] Chat 5 (17-nov, opción A): ingreso sin pantalla de configuración; URL y clave públicas fijas del CRM; solo entran roles con perfil. Falta la opción B con la Fase 1.
- [x] Chat 5 (19-nov): recuperación de contraseña solo para colaboradores, con aviso neutro, publicada (PR 40); Redirect URLs de `lana-rosa.github.io/CRM/` y plantilla en español hechas por Sara.
- [ ] Chat 5 (28-nov) · **Recuperación: llamada en vivo con correo real** (colaborador y no colaborador: mismo mensaje y solo llega correo al colaborador). Lo hace Sara o Jennifer (el chat no tiene red hacia Supabase). Detalle en `docs/recuperacion/LEEME.md`.
- [x] (4-dic, versión 3 publicada: acepta lana-rosa.github.io, larova.lanarosacrochet.com y lanarosacrm.saralmunoz1301.workers.dev y redirige a la misma dirección; faltan las Redirect URLs en Supabase, las pone Jennifer) Chat 5 (28-nov) · **Recuperación desde `larova.lanarosacrochet.com/CRM/`:** la función `recuperar-contrasena` solo acepta el origen `https://lana-rosa.github.io` y siempre redirige a `lana-rosa.github.io/CRM/`; desde la dirección nueva fallará. Arreglo pequeño: aceptar los dos orígenes, redirigir al del pedido y agregar la dirección nueva en Redirect URLs de Supabase (Jennifer). Decide cuándo: Orquestador General / Jennifer (fecha del cambio de dirección); lo hace el Chat 5. Sin esto, no cambiar la dirección del CRM.
- [x] Ingreso y recuperación (4-dic): Jennifer recuperó su acceso (recuperación desde larova); botón «Iniciar sesión con Google» (solo entra quien tiene perfil con rol); cierre por inactividad de 15 min (`inactividad.js`, copia del ERP con claves propias); contraseña mínima 12. Detalle en `docs/temas/indicadores-interfaz.md`.
- [x] (4-dic, hecho por Jennifer 9:34 a. m.; ingreso con Google probado en real, 0 cuentas sin perfil) Ingreso (4-dic): **apagar «Allow new users to sign up»** en Supabase del CRM (Authentication → Sign In / Providers → User Signups) para que una cuenta de Google ajena no quede creada sin perfil. Las cuentas de Equipo se crean con `admin-create-user`, que no se afecta. **Decide:** Jennifer.
- [x] (4-dic: Sara no la usa; quitada de la función v5; Site URL y Redirect URLs las cambia Jennifer) Ingreso (4-dic) · **Pregunta para Sara:** ¿usa la dirección `lanarosacrm.saralmunoz1301.workers.dev`? El Orquestador General no la tiene en sus notas (parece un Worker viejo de Sara en Cloudflare); hoy muestra «There is nothing here yet». Está en la función `recuperar-contrasena`, en las Redirect URLs y en la Site URL. Si no la usa: quitarla de la función y de Redirect URLs y poner la Site URL en `https://larova.lanarosacrochet.com/CRM/`. **Decide:** Sara.
- [x] (4-dic: Jennifer decidió que **sí los ve**; se deja como está) Tejedora (4-dic): hoy ve el **valor y el saldo** de sus pedidos (columnas Valor y Pago; la política `pedidos_tejedora_select` le deja leer la fila entera). ¿Debe verlos? **Decide:** Jennifer.
- [x] Chat 5: quitar Stock, Producción y Envíos sobrantes; arreglar Informes y Excel; fijar versión de supabase-js (13-nov, `supabase-js@2.118.0`).
- [x] Chat 3: quitar código muerto en `crearPedidoDesdeOportunidad` (13-nov).

## Mudanza del ERP a Cloudflare Pages (aviso del Orquestador ERP)
- [x] (4-dic: ahora `URL_ERP` = `https://larova.lanarosacrochet.com/erp/`, pedidos solo de consulta en el CRM) Chat 5: cuando el Orquestador General pase la dirección nueva (la confirman Sara/Jennifer al terminar la mudanza), cambiar el enlace `https://lana-rosa.github.io/ERP/` en `avisarPedidoEnERP` (index.html ~3446). Es el único enlace fijo al ERP.

## Fases siguientes (opción A decidida)
- [ ] Fase 1 (Chat 1): un solo cliente, enlazado con `terceros`.
- [ ] Fase 2 (Chat 2): ficha completa con todo el historial.
- [ ] Fase 3 (Chat 3): un solo embudo y automatizaciones desde la web y el ERP.
- [ ] Fase 4 (Chat 4): flujos de fidelización.
- [ ] Fase 5 (Chat 5): indicadores nuevos.
- [ ] Fase 6 (opcional): bandeja de WhatsApp/Instagram con la API de Meta.

## Para otro chat
(Anota aquí: fecha · chat que lo vio · para qué chat · qué es.)
- 17-nov · Chat 5 · Chat 1 (base): en la base del CRM `produccion_progreso`, `profiles` y `stock_items` tienen políticas para el rol `public`/`anon` (hoy sin efecto porque `anon` no tiene permiso de lectura en las tablas), y `crm_touch_oportunidad` es ejecutable por `anon`. Revisar y cerrar. `stock_items` y `produccion_progreso` ya no las lee nadie en el CRM.

## Para coordinar (lo hace solo el Orquestador CRM)
### Con el Orquestador ERP
- **`tercero_id` faltante (14-nov, Chat 1, lectura):** solo 18 de 36 `pedidos_canal_venta` lo tienen (16 de los 26 ligados al CRM no), 1 de 8 `ventas_pos` y 0 de 1 `ventas_academia`. Sin eso, `fn_crm_historial_compras`, `fn_crm_clientes_resumen` y `fn_crm_casas_cliente` muestran historial incompleto. Hay que llenarlo (dueño: ERP Chat 2 Pedidos); Chat 1 prepara la propuesta si se la piden.
- Fase 1 propuesta lista para revisión: `docs/fase1/propuesta.sql` + `LEEME.md` (13-nov). No se aplicó nada.
- **Revisar `oportunidades_venta`:** su política "Acceso total via service role" está puesta para `authenticated` con `true` (no para `service_role`). Por lectura, cualquier usuario con sesión podría ver/modificar todas las oportunidades. No probado.
- `anon` tiene permisos de tabla (leer/insertar) sobre `terceros`, `pedidos_canal_*`, `pedidos_web`, `ventas_*`, `oportunidades_venta`; hoy los frena la RLS.
- 10 de los 20 `terceros` vinculados al CRM tienen `acepta_tratamiento_datos = true` sin `medio_autorizacion` ni `version_politica`.
- Decidir: ¿se importan al ERP los 38 pagos del CRM (desglose anticipo/saldo)? Propuesta de Chat 1: no (toca caja y contabilidad).
- Cualquier cambio en la base del ERP (`terceros`, `oportunidades_venta`, vistas nuevas para el CRM).
- Embudo único: `oportunidades` (CRM) vs `oportunidades_venta` (ERP). Propuesta de etapas, vista `v_crm_embudo` y tabla `crm_oportunidades_detalle` en `docs/temas/embudo-seguimiento.md`; falta confirmar con ERP si `pedidos_canal_venta.referencia_crm_id` puede apuntar a `oportunidades_venta`.
### Con el Orquestador WEB
- `fn_crm_casas_cliente` (Fase 1): la función aplicada **no lee nada de la web** (Web Chat 5, 13-nov). La versión con web (la única que reconoce la casa **Agenda**) está lista y probada en `docs/fase1/propuesta-web-pendiente.sql`; se activa solo cuando la abogada apruebe esa finalidad (Ley 1581) y el Orquestador ERP dé el go.
- Carritos abandonados y formulario de personalizados → oportunidades del CRM.
- Reseñas, cuentas web y puntos en la ficha del cliente.
- Textos de los mensajes de fidelización (voz de marca, Web Chat 8).
