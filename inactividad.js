/* Cierre de sesión por inactividad — CRM (copia de inactividad.js del ERP, 4-dic-2026).
   Claves propias del CRM: la sesión del CRM es otra (otra base), así que la actividad en el ERP no la mantiene abierta.
   15 min sin usar la pantalla → aviso de 60 s con «Seguir conectada» → cierra la sesión.
   La actividad cuenta entre pestañas (localStorage) y el tiempo se mide con la hora real,
   así que una pestaña dormida se revisa al volver. No borra nada.
   Cada página llama: LarovaInactividad.iniciar({ haySesion, cerrar, pendientes, enviarPendientes, alCerrarOtraPestana }) */
(function () {
  'use strict';
  var CLAVE_ACTIVIDAD = 'lr_crm_ultima_actividad', CLAVE_CIERRE = 'lr_crm_cierre_inactividad';
  var cfg = null, aviso = null, finAviso = 0, extraHasta = 0, temporizador = null, ultimoRegistro = 0, ultimoIntentoEnvio = 0;
  var T = { inactivo: 15 * 60 * 1000, aviso: 60 * 1000, extra: 5 * 60 * 1000 };

  function ahora() { return Date.now(); }
  function leerActividad() { try { return parseInt(localStorage.getItem(CLAVE_ACTIVIDAD) || '0', 10) || 0; } catch (e) { return 0; } }
  function marcarActividad(forzar) {
    var t = ahora();
    if (!forzar && t - ultimoRegistro < Math.min(3000, T.inactivo / 4)) return; // no escribir en cada movimiento del ratón
    ultimoRegistro = t;
    try { localStorage.setItem(CLAVE_ACTIVIDAD, String(t)); } catch (e) { /* sin almacenamiento: se usa la memoria */ }
    memoria = t;
  }
  var memoria = ahora();
  function ultima() { return Math.max(leerActividad(), memoria); }

  function crearAviso() {
    var f = document.createElement('div');
    f.id = 'larovaAvisoInactividad'; f.setAttribute('role', 'alertdialog'); f.setAttribute('aria-modal', 'true'); f.setAttribute('aria-labelledby', 'larovaInactTitulo'); f.setAttribute('aria-describedby', 'larovaInactTexto');
    f.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(40,20,35,.55);display:flex;align-items:center;justify-content:center;padding:16px;';
    f.innerHTML = '<div style="background:#fff;border-radius:16px;max-width:380px;width:100%;padding:22px 22px 18px;box-shadow:0 12px 40px rgba(0,0,0,.3);font-family:Poppins,Arial,sans-serif;text-align:center;">'
      + '<div style="font-size:34px;" aria-hidden="true">⏳</div>'
      + '<h2 id="larovaInactTitulo" style="margin:6px 0 8px;font-size:18px;color:#3b2a35;">¿Sigues ahí?</h2>'
      + '<p id="larovaInactTexto" aria-live="polite" style="margin:0 0 16px;font-size:14px;color:#5a4a55;line-height:1.5;"></p>'
      + '<button type="button" id="larovaInactBoton" style="width:100%;border:none;border-radius:12px;background:#d8017c;color:#fff;font-weight:600;font-size:15px;padding:12px;cursor:pointer;">Seguir conectada</button></div>';
    document.body.appendChild(f);
    f.querySelector('#larovaInactBoton').addEventListener('click', seguirConectada);
    return f;
  }
  function textoAviso(t) { var el = aviso && aviso.querySelector('#larovaInactTexto'); if (el) el.textContent = t; }
  function mostrarAviso() {
    if (!aviso) aviso = crearAviso();
    aviso.style.display = 'flex'; finAviso = ahora() + T.aviso; extraHasta = 0;
    textoAviso('Tu sesión se cerrará en ' + Math.ceil(T.aviso / 1000) + ' s por inactividad. No se pierde nada de lo que guardaste.');
    var b = aviso.querySelector('#larovaInactBoton'); if (b) b.focus();
  }
  function ocultarAviso() { if (aviso) aviso.style.display = 'none'; finAviso = 0; extraHasta = 0; }
  function avisoVisible() { return aviso && aviso.style.display !== 'none' && finAviso > 0; }

  function seguirConectada() { marcarActividad(true); ocultarAviso(); }

  async function cerrarPorInactividad() {
    if (extraHasta && ahora() - ultimoIntentoEnvio < 10000) return; // en la espera extra se reintenta cada 10 s, no cada segundo
    ultimoIntentoEnvio = ahora();
    var n = 0; try { n = cfg.pendientes ? cfg.pendientes() : 0; } catch (e) { n = 0; }
    if (n > 0) {
      try { if (cfg.enviarPendientes) await cfg.enviarPendientes(); } catch (e) { /* se reintenta */ }
      try { n = cfg.pendientes(); } catch (e) { n = 0; }
      if (n > 0) {
        if (!extraHasta) extraHasta = ahora() + T.extra;
        if (ahora() < extraHasta) { textoAviso('Hay ' + n + ' venta(s) sin enviar al servidor. No cerramos tu sesión hasta que se envíen (máximo 5 minutos más). Toca «Seguir conectada» si sigues aquí.'); return; }
        // pasaron los 5 minutos extra: se cierra; las ventas siguen guardadas en este navegador y se envían al volver a entrar.
      }
    }
    ocultarAviso();
    try { localStorage.setItem(CLAVE_CIERRE, String(ahora())); } catch (e) { }
    try { if (cfg.registrarInactividad) await cfg.registrarInactividad(); } catch (e) { /* el registro nunca impide cerrar */ }
    try { await cfg.cerrar(); } catch (e) { /* aunque falle, la pantalla vuelve a la entrada */ }
  }

  function revisar() {
    if (!cfg || !cfg.haySesion()) { ocultarAviso(); return; }
    var inactivo = ahora() - ultima();
    if (avisoVisible()) {
      if (inactivo < T.inactivo) { ocultarAviso(); return; }   // otra pestaña estuvo activa
      var faltan = Math.max(0, Math.ceil((finAviso - ahora()) / 1000));
      if (finAviso && ahora() >= finAviso) { cerrarPorInactividad(); return; }
      if (!extraHasta) textoAviso('Tu sesión se cerrará en ' + faltan + ' s por inactividad. No se pierde nada de lo que guardaste.');
      return;
    }
    if (inactivo >= T.inactivo) mostrarAviso();
  }

  function iniciar(opciones, tiempos) {
    cfg = opciones; if (tiempos) for (var k in tiempos) T[k] = tiempos[k];
    marcarActividad(true);
    ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'wheel', 'click'].forEach(function (ev) {
      window.addEventListener(ev, function () { if (!avisoVisible()) marcarActividad(false); }, { passive: true, capture: true });
    });
    window.addEventListener('storage', function (e) {
      if (e.key === CLAVE_ACTIVIDAD) { memoria = Math.max(memoria, parseInt(e.newValue || '0', 10) || 0); revisar(); }
      if (e.key === CLAVE_CIERRE && cfg.alCerrarOtraPestana) { ocultarAviso(); try { cfg.alCerrarOtraPestana(); } catch (x) { } }
    });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) revisar(); });
    window.addEventListener('focus', revisar);
    window.addEventListener('pageshow', revisar);
    if (temporizador) clearInterval(temporizador);
    temporizador = setInterval(revisar, 1000); // se compara con la hora real: una pestaña dormida se corrige al despertar
  }
  window.LarovaInactividad = { iniciar: iniciar, _revisar: revisar, marcar: function () { marcarActividad(true); } };
})();
