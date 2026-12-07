/* =========================================================
   Del dicho al hecho · envio.js
   Envío de resultados evaluados al servidor del liceo
   (Google Apps Script) con confirmación verificable.

   1. Al terminar una partida EVALUADA, los resultados se guardan en
      una bandeja local (localStorage) antes de enviarlos.
   2. Se envían por POST con Content-Type text/plain: así el navegador
      no hace la consulta previa (preflight) que Apps Script no responde.
      Apps Script contesta con una redirección a googleusercontent.com,
      que fetch sigue automáticamente.
   3. Aunque el POST responda «ok», el juego NO da el envío por bueno
      hasta VERIFICARLO con una segunda consulta independiente (JSONP,
      que no depende de CORS): el servidor revisa que la fila exista en
      la planilla y que el PDF exista en Drive, y devuelve el recibo.
   4. Solo entonces se muestra «Informe enviado correctamente», se
      borra la bandeja y se eliminan nombres y apellidos guardados.
   5. Si algo falla, el envío queda pendiente y se puede reintentar sin
      duplicar: el servidor usa el identificador de partida como llave.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var el = DDH.el;
  var CFG = window.DDH_CONFIG || {};

  function url() { return (CFG.urlServidor || "").trim(); }
  function configurado() { return /^https:\/\/script\.google(usercontent)?\.com\/.+\/exec$/.test(url()) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/.+/.test(url()); }
  function espera(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------- Token secreto de la partida (para verificar el envío) ---------- */
  DDH.nuevoToken = function () {
    var a = new Uint8Array(16);
    try { (window.crypto || window.msCrypto).getRandomValues(a); } catch (e) { for (var i = 0; i < 16; i++) a[i] = Math.floor(Math.random() * 256); }
    return Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
  };

  /* ---------- JSONP (consulta GET que no depende de CORS) ---------- */
  var n = 0;
  function jsonp(params, ms) {
    return new Promise(function (resolve, reject) {
      if (!configurado()) return reject(new Error("sin_configurar"));
      var nombre = "ddhRespuesta" + Date.now().toString(36) + (n++);
      var qs = Object.keys(params).map(function (k) { return encodeURIComponent(k) + "=" + encodeURIComponent(params[k]); }).join("&");
      var s = document.createElement("script");
      var t = setTimeout(function () { limpiar(); reject(new Error("tiempo_agotado")); }, ms || 20000);
      function limpiar() { clearTimeout(t); try { delete window[nombre]; } catch (e) { window[nombre] = undefined; } if (s.parentNode) s.parentNode.removeChild(s); }
      window[nombre] = function (datos) { limpiar(); resolve(datos); };
      s.onerror = function () { limpiar(); reject(new Error("sin_conexion")); };
      s.src = url() + (url().indexOf("?") === -1 ? "?" : "&") + qs + "&callback=" + nombre + "&_=" + Date.now();
      document.head.appendChild(s);
    });
  }

  /* ---------- POST de resultados ---------- */
  function post(payload) {
    var ctrl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, (CFG.esperaServidor || 90) * 1000);
    return fetch(url(), {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.text(); }).then(function (txt) {
      clearTimeout(t);
      try { return JSON.parse(txt); } catch (e) { throw new Error("respuesta_ilegible"); }
    }, function (e) { clearTimeout(t); throw e; });
  }

  /* ---------- Sesión de evaluación (código del profesor) ---------- */
  function validarSesion(codigo, curso) {
    return jsonp({ accion: "sesion", codigo: codigo, curso: curso || "" }, 15000);
  }

  /* ---------- Datos que se envían ---------- */
  function sumaAyudas(e) {
    var r = e.registro || {}, t = { pista: 0, descarte: 0, herradura: 0, comodin: 0 };
    ["etapa1", "etapa2", "etapa3"].forEach(function (k) {
      var a = (r[k] || {}).ayudas || {};
      Object.keys(t).forEach(function (c) { t[c] += a[c] || 0; });
    });
    return t;
  }
  function construirPayload(e) {
    var r = e.registro || {}, res = DDH.Puntaje.calcular(e);
    var pares = {}, contexto = {}, desafios = {};
    var R1 = (r.etapa1 || {}).pares || {}, R2 = (r.etapa2 || {}).situaciones || {}, R3 = (r.etapa3 || {}).desafios || {};
    Object.keys(R1).forEach(function (id) { var x = R1[id]; pares[id] = { intentos: x.intentos || [], encontrado: !!x.encontrado, errores: x.errores || 0, asistido: !!x.asistido }; });
    Object.keys(R2).forEach(function (id) { var x = R2[id]; contexto[id] = { elecciones: x.elecciones || [], acierto: x.acierto, asistido: !!x.asistido, resuelta: !!x.resuelta }; });
    Object.keys(R3).forEach(function (id) { var x = R3[id]; desafios[id] = { tipo: x.tipo, mecanica: x.mecanica || null, respuestas: x.respuestas || [], acierto: x.acierto, asistido: !!x.asistido, resuelto: !!x.resuelto }; });
    var activo = ["etapa1", "etapa2", "etapa3"].reduce(function (s, k) { return s + ((r[k] || {}).tiempoMs || 0); }, 0);
    var album = DDH.Recompensas.album();
    return {
      tipo: "ddh-resultado",
      version: 6,
      idPartida: e.id,
      token: e.tokenEnvio,
      modo: e.modo,
      sesion: (e.sesion && e.sesion.codigo) || "",
      jugador: { nombres: e.jugador.nombres, apellidos: e.jugador.apellidos, curso: e.jugador.curso },
      inicio: e.inicio,
      fin: e.fin || new Date().toISOString(),
      tiempoActivoMs: activo,
      plan: { pares: e.plan.pares, contexto: e.plan.contexto, desafios: e.plan.desafios },
      respuestas: { pares: pares, contexto: contexto, desafios: desafios },
      recreativo: {
        monedasGanadas: e.monedasGanadas || 0, monedasFinales: e.monedas || 0,
        copihuesPerdidos: e.copihuesPerdidos || 0, copihuesGanados: e.vidasGanadas || 0, recuperaciones: e.recuperaciones || 0,
        ayudas: sumaAyudas(e), compras: (e.compras || []).length, rachaMax: e.rachaMax || 0,
        sellosPartida: (e.sellos || []).slice(), sellosColeccion: Object.keys(album.sellos || {}).length
      },
      resultadoCliente: { nota: res.nota, porcentaje: Math.round(res.porcentaje * 100) / 100, habilidades: res.habilidades.map(function (h) { return { clave: h.clave, nota: h.nota, porcentaje: Math.round(h.porcentaje * 100) / 100 }; }) },
      cliente: { juego: DDH.config.version, pantalla: (window.screen ? screen.width + "x" + screen.height : ""), tactil: "ontouchstart" in window }
    };
  }

  /* ---------- Bandeja local ---------- */
  function bandeja() { return DDH.cargar("envios", []); }
  function guardarBandeja(l) { if (l.length) DDH.guardar("envios", l); else DDH.borrar("envios"); }
  function buscar(id) { return bandeja().filter(function (x) { return x.id === id; })[0] || null; }
  function actualizar(id, cambios) {
    var l = bandeja();
    l.forEach(function (x) { if (x.id === id) Object.keys(cambios).forEach(function (k) { x[k] = cambios[k]; }); });
    guardarBandeja(l);
  }
  function encolar(e) {
    if (e.modo !== "evaluada" || !e.terminada) return null;
    if (e.envio && e.envio.estado === "confirmado") return null;
    var l = bandeja();
    if (!l.some(function (x) { return x.id === e.id; })) {
      l.push({ id: e.id, payload: construirPayload(e), estado: "pendiente", intentos: 0, error: "", creado: new Date().toISOString() });
      guardarBandeja(l);
    }
    return buscar(e.id);
  }

  /* ---------- Confirmación y borrado de datos personales ---------- */
  function confirmar(id, v) {
    var l = bandeja().filter(function (x) { return x.id !== id; });
    guardarBandeja(l);
    var recibos = DDH.cargar("recibos", []);
    if (!recibos.some(function (r) { return r.id === id; })) recibos.push({ id: id, recibo: v.recibo, fecha: new Date().toISOString(), nota: v.notaOficial });
    DDH.guardar("recibos", recibos.slice(-20));
    // datos personales: se borran del almacenamiento local (quedan solo en memoria mientras la pantalla esté abierta)
    var e = DDH.estado;
    if (e && e.id === id) {
      if (e.jugador && e.jugador.nombres) DDH.memoriaJugador = { nombres: e.jugador.nombres, apellidos: e.jugador.apellidos, curso: e.jugador.curso };
      e.jugador = { nombres: "", apellidos: "", curso: e.jugador ? e.jugador.curso : "", anonimo: true };
      e.envio = { estado: "confirmado", recibo: v.recibo, notaOficial: v.notaOficial, fecha: new Date().toISOString() };
      DDH.guardarPartida();
    } else {
      var p = DDH.cargar("partida", null);
      if (p && p.id === id) { p.jugador = { nombres: "", apellidos: "", curso: p.jugador ? p.jugador.curso : "", anonimo: true }; p.envio = { estado: "confirmado", recibo: v.recibo, notaOficial: v.notaOficial }; DDH.guardar("partida", p); }
    }
    DDH.borrar("ultimoJugador");
    try { window.dispatchEvent(new CustomEvent("ddh-envio-confirmado", { detail: { id: id, recibo: v.recibo, notaOficial: v.notaOficial, intento: v.intento } })); } catch (x) {}
  }

  /* ---------- Envío con verificación ----------
     alEstado(estado, datos): preparando · enviando · verificando · confirmado · pendiente · rechazado · sin_configurar */
  var enCurso = {};
  function enviar(id, alEstado) {
    alEstado = alEstado || function () {};
    if (!configurado()) { alEstado("sin_configurar", {}); return Promise.resolve("sin_configurar"); }
    if (enCurso[id]) return enCurso[id];
    var item = buscar(id);
    if (!item) {
      // ¿ya se confirmó (por ejemplo, con el reintento automático al volver la conexión)?
      var rc = DDH.cargar("recibos", []).filter(function (r) { return r.id === id; })[0];
      if (rc) { alEstado("confirmado", { recibo: rc.recibo, notaOficial: rc.nota }); return Promise.resolve("confirmado"); }
      alEstado("rechazado", { mensaje: "No hay resultados guardados para esta partida." }); return Promise.resolve("rechazado");
    }
    var p = (async function () {
      actualizar(id, { intentos: (item.intentos || 0) + 1, ultimoIntento: new Date().toISOString() });
      alEstado("enviando", {});
      var resp = null, fallo = null;
      try { resp = await post(item.payload); } catch (x) { fallo = x; }
      if (resp && resp.ok === false && !resp.reintentar) {
        actualizar(id, { estado: "rechazado", error: resp.error || "Envío rechazado" });
        alEstado("rechazado", { mensaje: resp.error || "El servidor rechazó el envío." });
        return "rechazado";
      }
      alEstado("verificando", {});
      // verificación independiente (también cuando el POST falló: pudo llegar igual)
      var esperas = resp && resp.ok ? [300, 2000, 4000] : [1500, 4000, 8000];
      for (var k = 0; k < esperas.length; k++) {
        await espera(esperas[k]);
        var v = null;
        try { v = await jsonp({ accion: "verificar", id: id, token: item.payload.token }, 20000); } catch (x) { fallo = fallo || x; continue; }
        if (v && v.ok && v.estado === "registrado" && v.recibo && (!resp || !resp.recibo || resp.recibo === v.recibo)) {
          confirmar(id, v);
          alEstado("confirmado", { recibo: v.recibo, notaOficial: v.notaOficial, intento: v.intento, observado: v.observado });
          return "confirmado";
        }
        if (v && v.ok === false && v.error) fallo = new Error(v.error);
      }
      var msg = resp && resp.ok === false ? (resp.error || "El servidor está ocupado.") : fallo ? (fallo.message === "sin_conexion" || fallo.name === "TypeError" ? "Sin conexión con el servidor." : fallo.message === "tiempo_agotado" || fallo.name === "AbortError" ? "El servidor tardó demasiado en responder." : "No se pudo comprobar la recepción.") : "El servidor no confirmó la recepción.";
      actualizar(id, { estado: "pendiente", error: msg });
      alEstado("pendiente", { mensaje: msg });
      return "pendiente";
    })();
    enCurso[id] = p;
    p.then(function () { delete enCurso[id]; }, function () { delete enCurso[id]; });
    return p;
  }
  function reintentarPendientes(alTerminar) {
    if (!configurado()) return;
    bandeja().forEach(function (x) {
      enviar(x.id, function (estado, d) {
        if (estado === "confirmado") {
          if (DDH.Recompensas) DDH.Recompensas.aviso("Informe enviado correctamente · recibo " + d.recibo, "libro");
          if (alTerminar) alTerminar(estado, d);
        }
      });
    });
  }
  window.addEventListener("online", function () { reintentarPendientes(); });

  /* ---------- Panel del envío en la pantalla de resultados ---------- */
  var TEXTOS = {
    preparando: "Preparando tus resultados…",
    enviando: "Enviando tus resultados al servidor del liceo…",
    verificando: "Comprobando que tu informe quedó guardado…",
    sin_configurar: "El envío de informes aún no está configurado en este juego. Tus resultados quedaron guardados en este dispositivo: avísale a tu profesor.",
    pendiente: "No se pudo confirmar la recepción. Tus resultados quedaron guardados en este dispositivo y puedes reintentar sin que se dupliquen.",
    rechazado: "El servidor no aceptó el envío."
  };
  function panel(e) {
    var caja = el("section", { class: "envio-panel vineta", "aria-labelledby": "envio-t", role: "region" });
    caja.appendChild(el("h2", { id: "envio-t", text: "Informe para tu profesor" }));
    var icono = el("span", { class: "envio-ico", "aria-hidden": "true" });
    var estado = el("p", { class: "envio-estado", role: "status", "aria-live": "polite" });
    caja.appendChild(el("div", { class: "envio-fila" }, [icono, estado]));
    var detalle = el("p", { class: "envio-detalle" });
    caja.appendChild(detalle);
    var botones = el("div", { class: "final-botones envio-botones" });
    caja.appendChild(botones);
    var autos = 0, reloj = null;
    function pintar(est, d) {
      d = d || {};
      if (reloj) { clearInterval(reloj); reloj = null; }
      caja.setAttribute("data-estado", est);
      botones.innerHTML = ""; detalle.textContent = "";
      icono.innerHTML = DDH.icono(est === "confirmado" ? "estrella" : est === "pendiente" || est === "rechazado" || est === "sin_configurar" ? "cerrar" : "reloj");
      if (est === "confirmado") {
        estado.innerHTML = "<b>Informe enviado correctamente.</b> El servidor confirmó que tu informe quedó guardado.";
        detalle.innerHTML = "Recibo: <b class=\"envio-recibo\">" + DDH.esc(d.recibo) + "</b>" + (d.intento ? " · Intento n.° " + d.intento : "") + (d.notaOficial !== undefined && d.notaOficial !== null ? " · Nota registrada: <b>" + DDH.Puntaje.formatoNota(d.notaOficial) + "</b>" : "") + ". Tus nombres ya se borraron de este dispositivo.";
        DDH.sonar("exito");
      } else {
        estado.textContent = TEXTOS[est] || "";
        if (est === "rechazado" && d.mensaje) detalle.textContent = "Motivo: " + d.mensaje + " Muestra esta pantalla a tu profesor.";
        else if (est === "pendiente" && d.mensaje) detalle.textContent = d.mensaje + " No cierres el juego ni borres los datos del navegador: tus resultados están guardados aquí.";
        if (est === "pendiente" || est === "rechazado") botones.appendChild(DDH.boton("Reintentar envío", { icono: "flecha", estilo: "amarillo", alClic: iniciar }));
        // reintento automático (por ejemplo, si muchos compañeros envían a la vez)
        if (est === "pendiente" && autos < 8 && navigator.onLine !== false) {
          autos++;
          var faltan = Math.round(15 + Math.random() * 25) + autos * 5;
          var aviso = el("p", { class: "envio-auto" });
          detalle.appendChild(aviso);
          reloj = setInterval(function () {
            if (!document.body.contains(caja)) { clearInterval(reloj); reloj = null; return; }
            faltan--;
            aviso.textContent = "Se reintentará automáticamente en " + faltan + " s.";
            if (faltan <= 0) { clearInterval(reloj); reloj = null; iniciar(); }
          }, 1000);
        }
      }
    }
    function iniciar() { pintar("preparando"); enviar(e.id, pintar); }
    // si el envío se confirma en segundo plano (reintento automático), el panel se actualiza
    function alConfirmar(ev) {
      if (!document.body.contains(caja)) return window.removeEventListener("ddh-envio-confirmado", alConfirmar);
      if (ev.detail && ev.detail.id === e.id && caja.getAttribute("data-estado") !== "confirmado") pintar("confirmado", ev.detail);
    }
    window.addEventListener("ddh-envio-confirmado", alConfirmar);
    if (e.envio && e.envio.estado === "confirmado") pintar("confirmado", e.envio);
    else if (!configurado()) { encolar(e); pintar("sin_configurar"); }
    else { encolar(e); setTimeout(iniciar, 600); }
    return caja;
  }

  /* ---------- Aviso de envíos pendientes (portada) ---------- */
  function avisoPendientes(cont) {
    var l = bandeja();
    if (!l.length) return null;
    var a = el("div", { class: "envio-aviso vineta", role: "status" });
    var txt = el("p", { html: "Hay <b>" + l.length + "</b> informe(s) de evaluación pendientes de envío en este dispositivo." });
    a.appendChild(txt);
    if (configurado()) a.appendChild(DDH.boton("Enviar ahora", { icono: "flecha", estilo: "amarillo", alClic: function () {
      txt.textContent = "Enviando y comprobando…";
      var quedan = l.length;
      l.forEach(function (x) { enviar(x.id, function (est, d) {
        if (est === "confirmado") { quedan--; DDH.Recompensas.aviso("Informe enviado correctamente · recibo " + d.recibo, "libro"); }
        if (est === "confirmado" || est === "pendiente" || est === "rechazado") txt.textContent = quedan ? "Quedan " + quedan + " informe(s) por confirmar." : "¡Listo! Todos los informes fueron confirmados.";
      }); });
    } }));
    cont.appendChild(a);
    return a;
  }

  DDH.Envio = {
    configurado: configurado,
    validarSesion: validarSesion,
    construirPayload: construirPayload,
    bandeja: bandeja,
    encolar: encolar,
    enviar: enviar,
    reintentarPendientes: reintentarPendientes,
    panel: panel,
    avisoPendientes: avisoPendientes,
    jsonp: jsonp
  };
})();
