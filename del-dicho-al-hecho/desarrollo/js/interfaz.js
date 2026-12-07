/* =========================================================
   Del dicho al hecho · interfaz.js
   Navegación con paso de página, botones de historieta,
   diálogo de Don Peiro, HUD de etapa y ventanas modales.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var el = DDH.el;

  /* =======================================================
     NAVEGACIÓN: cada escena es una página de la revista
     ======================================================= */
  var escenas = {};
  var actual = null;     // { nombre, pagina, limpiar }
  var navegando = false;

  DDH.registrarEscena = function (nombre, fn) { escenas[nombre] = fn; };

  DDH.ir = function (nombre, datos, op) {
    op = op || {};
    if (navegando && !op.forzar) return;
    if (!escenas[nombre]) { console.error("Escena desconocida:", nombre); return; }
    var app = DDH.$("#app");
    var pagina = el("section", { class: "pagina papel escena-" + nombre, "data-escena": nombre });
    var res = escenas[nombre](pagina, datos || {}) || {};
    var anterior = actual;
    actual = { nombre: nombre, pagina: pagina, limpiar: res.limpiar };
    if (DDH.estado && nombre !== "portada" && nombre !== "registro" && nombre !== "galeria") {
      DDH.estado.escena = nombre;
      DDH.estado.datosEscena = datos || {};
      DDH.guardarPartida();
    }
    cerrarModal(true);

    if (!anterior || op.sinAnimacion || DDH.movimientoReducido()) {
      app.innerHTML = "";
      app.appendChild(pagina);
      if (anterior && anterior.limpiar) anterior.limpiar();
      if (res.alMostrar) res.alMostrar();
      enfocar(pagina);
      return;
    }

    navegando = true;
    DDH.sonar("pagina");
    var atras = op.direccion === "atras";
    var sombra = el("div", { class: "sombra-pagina" });
    if (!atras) {
      // la página actual se da vuelta y deja ver la nueva
      app.insertBefore(pagina, anterior.pagina);
      anterior.pagina.appendChild(el("div", { class: "brillo-pagina" }));
      pagina.appendChild(sombra);
      anterior.pagina.classList.add("voltea-adelante");
    } else {
      // la nueva página llega desde la izquierda y cubre la actual
      app.appendChild(pagina);
      pagina.appendChild(el("div", { class: "brillo-pagina" }));
      anterior.pagina.appendChild(sombra);
      pagina.classList.add("voltea-atras");
    }
    if (res.alMostrar) setTimeout(res.alMostrar, 380);
    setTimeout(function () {
      anterior.pagina.remove();
      if (anterior.limpiar) anterior.limpiar();
      pagina.classList.remove("voltea-atras");
      DDH.$$(".sombra-pagina, .brillo-pagina", pagina).forEach(function (n) { n.remove(); });
      navegando = false;
      enfocar(pagina);
    }, 820);
  };
  DDH.escenaActual = function () { return actual ? actual.nombre : null; };

  function enfocar(pagina) {
    var f = pagina.querySelector("[data-foco]") || pagina.querySelector("h1, h2");
    if (f) { if (!f.hasAttribute("tabindex")) f.setAttribute("tabindex", "-1"); try { f.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* =======================================================
     BOTONES DE HISTORIETA
     ======================================================= */
  DDH.boton = function (texto, op) {
    op = op || {};
    var b = el("button", {
      type: "button",
      class: "boton " + (op.estilo || "crema") + (op.clase ? " " + op.clase : ""),
      "aria-label": op.etiqueta || null,
      disabled: op.deshabilitado || null
    });
    if (op.icono) b.appendChild(el("span", { class: "boton-icono", html: DDH.icono(op.icono) }));
    b.appendChild(el("span", { class: "boton-texto", text: texto }));
    if (op.sub) b.appendChild(el("span", { class: "boton-sub", text: op.sub }));
    if (op.giro !== undefined) b.style.setProperty("--giro", op.giro + "deg");
    b.addEventListener("click", function (ev) {
      if (b.disabled) return;
      DDH.sonar("clic");
      b.classList.remove("apretado"); void b.offsetWidth; b.classList.add("apretado");
      if (op.alClic) op.alClic(ev);
    });
    return b;
  };
  DDH.botonSonido = function (op) {
    op = op || {};
    var b = DDH.boton("Sonido", { icono: "sonido", estilo: op.estilo || "crema", clase: "boton-sonido " + (op.clase || ""), alClic: function () { DDH.alternarSonido(); } });
    b.setAttribute("data-boton-sonido", "");
    DDH.pintarBotonSonido(b);
    return b;
  };

  /* =======================================================
     DIÁLOGO DE DON PEIRO (barra inferior con globo)
     ======================================================= */
  DDH.Dialogo = function (contenedor, op) {
    op = op || {};
    var raiz = el("div", { class: "dialogo" + (op.clase ? " " + op.clase : "") });
    var retrato = el("div", { class: "dialogo-retrato" });
    var globo = el("div", { class: "globo cola-izq dialogo-globo", role: "status", "aria-live": "polite" });
    var nombre = el("div", { class: "dialogo-nombre", text: "Don Peiro" });
    var texto = el("p", { class: "dialogo-texto" });
    var seguir = el("span", { class: "dialogo-seguir", "aria-hidden": "true", text: "▶" });
    globo.appendChild(nombre); globo.appendChild(texto); globo.appendChild(seguir);
    raiz.appendChild(retrato); raiz.appendChild(globo);
    contenedor.appendChild(raiz);

    var dp = DDH.DonPeiro.crear(retrato, { pose: op.pose || "explicando" });
    var escribiendo = null, cola = [], resolverActual = null;

    function terminarEscritura() {
      if (escribiendo) {
        clearTimeout(escribiendo.t);
        texto.innerHTML = escribiendo.html;
        escribiendo = null;
        dp.hablar(false);
        if (escribiendo === null) globo.classList.toggle("con-mas", cola.length > 0);
        var r = resolverActual; resolverActual = null;
        if (r) r();
      }
    }

    function escribir(linea) {
      return new Promise(function (resolve) {
        if (linea.pose) dp.pose(linea.pose);
        var html = linea.html || DDH.esc(linea.texto || "");
        var plano = linea.texto || html.replace(/<[^>]+>/g, "");
        if (DDH.movimientoReducido() || linea.instantaneo) {
          texto.innerHTML = html; resolve(); return;
        }
        texto.innerHTML = "";
        dp.hablar(true);
        var i = 0;
        escribiendo = { html: html, t: 0 };
        resolverActual = resolve;
        globo.classList.remove("con-mas");
        (function paso() {
          if (!escribiendo) return;
          i += 2;
          texto.textContent = plano.slice(0, i);
          if (i % 6 === 0) DDH.sonar("tecla");
          if (i >= plano.length) { terminarEscritura(); return; }
          escribiendo.t = setTimeout(paso, 24);
        })();
      });
    }

    globo.addEventListener("click", function () {
      if (escribiendo) { terminarEscritura(); return; }
      if (cola.length) avanzar();
    });

    function avanzar() {
      var l = cola.shift();
      if (!l) return;
      escribir(l).then(function () {
        globo.classList.toggle("con-mas", cola.length > 0);
        if (!cola.length && l.alTerminar) l.alTerminar();
      });
    }

    return {
      elemento: raiz,
      don: dp,
      /* decir("texto", {pose}) o decir([{texto, pose}, ...]) */
      decir: function (lineas, opc) {
        if (!Array.isArray(lineas)) lineas = [Object.assign({ texto: lineas }, opc || {})];
        lineas = lineas.map(function (l) { return typeof l === "string" ? { texto: l } : l; });
        if (escribiendo) { clearTimeout(escribiendo.t); escribiendo = null; dp.hablar(false); }
        cola = lineas.slice(1);
        var ultimo = lineas[lineas.length - 1];
        return new Promise(function (resolve) {
          var prev = ultimo.alTerminar;
          ultimo.alTerminar = function () { if (prev) prev(); resolve(); };
          escribir(lineas[0]).then(function () {
            globo.classList.toggle("con-mas", cola.length > 0);
            if (!cola.length) ultimo.alTerminar();
          });
        });
      },
      pose: function (p) { dp.pose(p); },
      destruir: function () { if (escribiendo) clearTimeout(escribiendo.t); dp.destruir(); raiz.remove(); }
    };
  };

  /* =======================================================
     HUD DE ETAPA: etapa, vidas, monedas, progreso, ayudas
     ======================================================= */
  var AYUDAS = [
    { clave: "pista", nombre: "Pista", icono: "pista", desc: "Don Peiro te da un consejo" },
    { clave: "descarte", nombre: "Tijeras", icono: "descarte", desc: "Elimina una alternativa incorrecta" },
    { clave: "herradura", nombre: "Herradura", icono: "herradura", desc: "Protege un copihue ante un error" },
    { clave: "comodin", nombre: "Refranero", icono: "libro", desc: "Comodín: muestra la respuesta (el desafío queda sin puntaje)" }
  ];
  DDH.AYUDAS = AYUDAS;

  DDH.HUD = function (contenedor, op) {
    op = op || {};
    var e = DDH.estado;
    var etapa = op.etapa ? DDH.config.etapas[op.etapa - 1] : null;
    var ronda = op.ronda || 1, nRondas = DDH.config.rondas.length;
    var raiz = el("header", { class: "hud" });

    // Indicador de etapa y ronda
    var fichas = "";
    if (etapa) for (var r = 1; r <= nRondas; r++) fichas += '<i class="' + (r < ronda ? "hecha" : r === ronda ? "actual" : "") + '"></i>';
    var cartel = el("div", { class: "hud-etapa" }, [
      el("span", { class: "hud-etapa-num", html: etapa ? "ETAPA " + etapa.n + ' <b class="hud-ronda">· RONDA ' + ronda + "/" + nRondas + '</b><span class="hud-rondas" aria-hidden="true">' + fichas + "</span>" : "ÍNDICE" }),
      el("span", { class: "hud-etapa-nombre", text: etapa ? etapa.titulo : "Revista N° " + (DDH.edicionActual || 1) })
    ]);

    // Vidas (copihues)
    var vidas = el("div", { class: "hud-vidas", role: "img" });
    function pintarVidas() {
      vidas.innerHTML = "";
      var casillasV = Math.max(DDH.config.vidasIniciales, e.vidas);
      vidas.setAttribute("aria-label", "Copihues (vidas): " + e.vidas);
      vidas.classList.toggle("muchas", casillasV > 3);
      for (var i = 0; i < casillasV; i++) {
        vidas.appendChild(el("span", { class: "copihue" + (i < e.vidas ? "" : " marchito"), html: DDH.icono("copihue") }));
      }
    }

    // Monedas
    var cifra = el("span", { class: "hud-monedas-cifra", text: String(e.monedas) });
    var monedas = el("div", { class: "hud-monedas", "aria-label": "Monedas" }, [
      el("span", { class: "hud-moneda-ico", html: DDH.icono("moneda") }), cifra
    ]);

    // Progreso (camino de viñetas)
    var total = op.total || (etapa ? etapa.items : DDH.config.etapas.length);
    var prog = el("div", { class: "hud-progreso", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(total) });
    var barra = el("div", { class: "hud-progreso-barra" });
    var relleno = el("div", { class: "hud-progreso-relleno" });
    var marcador = el("div", { class: "hud-progreso-marca", html: '<svg viewBox="0 0 40 30"><g filter="url(#trazo1)"><ellipse cx="20" cy="20" rx="19" ry="6" fill="#E9C46A" stroke="#1E140D" stroke-width="2.4"/><path d="M10 20 C10 12 11 6 14 4 C20 2 26 2 28 4 C30 8 30 14 30 20 Z" fill="#E9C46A" stroke="#1E140D" stroke-width="2.4"/><path d="M10 16 C18 18 24 18 30 16 L30 19 C24 21 18 21 10 19Z" fill="#C8312B"/></g></svg>' });
    barra.appendChild(relleno);
    var casillas = el("div", { class: "hud-casillas" });
    for (var k = 0; k < total; k++) casillas.appendChild(el("i"));
    barra.appendChild(casillas);
    barra.appendChild(marcador);
    var progTexto = el("span", { class: "hud-progreso-texto" });
    prog.appendChild(barra); prog.appendChild(progTexto);
    function pintarProgreso() {
      var v = etapa ? Math.min(e.progreso || 0, total) : e.etapasCompletas.length;
      var pct = (v / total) * 100;
      relleno.style.width = pct + "%";
      marcador.style.left = pct + "%";
      prog.setAttribute("aria-valuenow", String(v));
      progTexto.textContent = v + "/" + total;
      DDH.$$("i", casillas).forEach(function (c, i) { c.classList.toggle("hecha", i < v); });
    }

    // Inventario de ayudas
    var inventario = el("div", { class: "hud-ayudas", role: "group", "aria-label": "Inventario de ayudas" });
    function pintarAyudas() {
      inventario.innerHTML = "";
      AYUDAS.forEach(function (a) {
        var n = e.ayudas[a.clave] || 0;
        var b = el("button", { type: "button", class: "ayuda" + (n ? "" : " agotada"), title: a.nombre + ": " + a.desc, "aria-label": a.nombre + " (" + n + "). " + a.desc, disabled: n ? null : true },
          [el("span", { class: "ayuda-ico", html: DDH.icono(a.icono) }), el("span", { class: "ayuda-n", text: String(n) })]);
        b.addEventListener("click", function () {
          if (!e.ayudas[a.clave]) return;
          if (a.clave === "comodin" && !b.confirmado) {
            // el comodín entrega la respuesta: se pide confirmación
            var c = el("div", { class: "confirma-comodin" }, [
              el("p", { html: "Si abro el <b>Refranero</b>, te muestro la respuesta de este desafío, pero quedará como <b>resuelto con ayuda</b> y <b>no sumará puntaje</b> a tu nota." }),
              el("div", { class: "final-botones" }, [
                DDH.boton("Sí, ábrelo", { icono: "libro", estilo: "amarillo", alClic: function () { DDH.cerrarModal(true); b.confirmado = true; b.click(); b.confirmado = false; } }),
                DDH.boton("Mejor no", { alClic: function () { DDH.cerrarModal(true); } })
              ])
            ]);
            DDH.abrirModal("¿Abrir el Refranero?", c);
            return;
          }
          // la escena decide si la ayuda se puede usar ahora; si devuelve false, no se gasta
          var ok = op.alUsarAyuda ? op.alUsarAyuda(a) : true;
          if (ok === false) { DDH.sonar("error"); b.classList.remove("negada"); void b.offsetWidth; b.classList.add("negada"); return; }
          e.ayudas[a.clave]--;
          DDH.guardarPartida();
          DDH.sonar("ayuda");
          b.classList.add("usada");
          setTimeout(pintarAyudas, 450);
        });
        inventario.appendChild(b);
      });
    }

    // Almacén
    var tienda = el("button", { type: "button", class: "hud-tienda", "aria-label": "Almacén de ayudas", title: "Almacén de la Mari", html: DDH.icono("tienda") });
    tienda.addEventListener("click", function () { DDH.sonar("clic"); if (DDH.Recompensas) DDH.Recompensas.abrirTienda(); });
    // Pausa
    var pausa = el("button", { type: "button", class: "hud-pausa", "aria-label": "Pausa", html: DDH.icono("pausa") });
    pausa.addEventListener("click", function () { DDH.sonar("clic"); DDH.menuPausa(op.alSalir); });

    var fila1 = el("div", { class: "hud-fila" }, [cartel, el("div", { class: "hud-contadores" }, [vidas, monedas]), pausa]);
    var fila2 = el("div", { class: "hud-fila hud-fila2" }, [prog, el("div", { class: "hud-ayudas-caja" }, [inventario, tienda])]);
    raiz.appendChild(fila1); raiz.appendChild(fila2);
    contenedor.appendChild(raiz);
    pintarVidas(); pintarProgreso(); pintarAyudas();

    var api = {
      elemento: raiz,
      actualizar: function () { cifra.textContent = String(e.monedas); pintarVidas(); pintarProgreso(); pintarAyudas(); },
      sumarMonedas: function (n) {
        var desde = e.monedas;
        e.monedas += n;
        e.monedasGanadas = (e.monedasGanadas || 0) + n;
        DDH.guardarPartida();
        DDH.sonar("moneda");
        monedas.classList.remove("salta"); void monedas.offsetWidth; monedas.classList.add("salta");
        var paso = Math.max(1, Math.ceil(n / 12)), v = desde;
        var t = setInterval(function () { v = Math.min(e.monedas, v + paso); cifra.textContent = String(v); if (v >= e.monedas) clearInterval(t); }, 45);
        var volando = el("span", { class: "moneda-vuela", text: "+" + n });
        monedas.appendChild(volando);
        setTimeout(function () { volando.remove(); }, 1000);
      },
      perderVida: function () {
        if (e.vidas <= 0) return 0;
        e.vidas--;
        e.copihuesPerdidos = (e.copihuesPerdidos || 0) + 1;
        DDH.guardarPartida();
        DDH.sonar("vida");
        var flores = DDH.$$(".copihue", vidas);
        var f = flores[e.vidas];
        if (f) { f.classList.add("cae"); setTimeout(pintarVidas, 900); }
        raiz.classList.remove("golpe"); void raiz.offsetWidth; raiz.classList.add("golpe");
        return e.vidas;
      },
      recuperarVidas: function () { e.vidas = Math.max(e.vidas, DDH.config.vidasIniciales); DDH.guardarPartida(); pintarVidas(); },
      fijarProgreso: function (v) { e.progreso = Math.max(0, Math.min(total, v)); pintarProgreso(); },
      avanzar: function () {
        e.progreso = Math.min(total, (e.progreso || 0) + 1);
        DDH.guardarPartida();
        pintarProgreso();
        return e.progreso;
      },
      total: total
    };
    DDH.hudActual = api;
    return api;
  };

  /* =======================================================
     VENTANAS MODALES
     ======================================================= */
  var capa = null, alCerrarModal = null, focoPrevio = null;
  DDH.abrirModal = function (titulo, contenido, op) {
    op = op || {};
    capa = DDH.$("#capa-modal");
    cerrarModal(true);
    focoPrevio = document.activeElement;
    capa.innerHTML = "";
    capa.hidden = false;
    var caja = el("div", { class: "modal papel " + (op.clase || ""), role: "dialog", "aria-modal": "true", "aria-labelledby": "modal-titulo" });
    var cab = el("div", { class: "modal-cabecera" }, [el("h2", { id: "modal-titulo", class: "modal-titulo", text: titulo, tabindex: "-1" })]);
    var x = el("button", { type: "button", class: "modal-cerrar", "aria-label": "Cerrar", html: DDH.icono("cerrar") });
    x.addEventListener("click", function () { DDH.sonar("clic"); cerrarModal(); });
    cab.appendChild(x);
    caja.appendChild(cab);
    var cuerpo = el("div", { class: "modal-cuerpo" });
    if (typeof contenido === "string") cuerpo.innerHTML = contenido; else cuerpo.appendChild(contenido);
    caja.appendChild(cuerpo);
    capa.appendChild(caja);
    capa.onclick = function (ev) { if (ev.target === capa && !op.obligatorio) cerrarModal(); };
    alCerrarModal = op.alCerrar || null;
    requestAnimationFrame(function () { capa.classList.add("visible"); DDH.$("#modal-titulo").focus(); });
    DDH.sonar("pagina");
    return { cuerpo: cuerpo, caja: caja, cerrar: cerrarModal };
  };
  function cerrarModal(silencioso) {
    capa = capa || DDH.$("#capa-modal");
    if (!capa || capa.hidden) return;
    capa.classList.remove("visible");
    capa.hidden = true;
    capa.innerHTML = "";
    var cb = alCerrarModal; alCerrarModal = null;
    if (cb && silencioso !== true) cb();
    if (focoPrevio && focoPrevio.focus && silencioso !== true) { try { focoPrevio.focus(); } catch (e) {} }
  }
  DDH.cerrarModal = cerrarModal;
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && capa && !capa.hidden) cerrarModal();
  });

  /* ---------- Cómo jugar ---------- */
  DDH.comoJugar = function () {
    var c = el("div", { class: "como-jugar" });
    var paneles = [
      { t: "Don Peiro te guía", d: "Él te presenta cada desafío, te explica las reglas y te da consejos. Toca su globo para leer más rápido.", arte: DDH.DonPeiro.svg("saludando") },
      { t: "Tres etapas, tres rondas", d: "Cada partida trae <b>30 desafíos</b> en 3 etapas de <b>3 rondas</b> que suben de dificultad.<br><b>1. Los pares (8):</b> da vuelta tarjetas y une cada refrán con su significado. ¡Ojo con las tarjetas trampa! Mirar es gratis: solo cuentan los intentos que confirmas.<br><b>2. Los enredos (8):</b> lee historietas viñeta a viñeta y elige, entre cuatro, el refrán que mejor resume lo ocurrido (dos intentos).<br><b>3. Los desafíos:</b> 14 desafíos mezclados. <i>Completar</i>: elige, arrastra o toca las palabras que faltan. <i>Corregir</i>: toca la parte equivocada del refrán y elige el reemplazo. <i>Aplicar</i>: aconseja a un personaje con un refrán y mira cómo termina su historia. Dos intentos por desafío.", arte: DDH.icono("libro") },
      { t: "Copihues y monedas", d: "Comienzas con <b>3 copihues</b> (vidas) y puedes juntar hasta 5: con rachas de aciertos, al terminar cada etapa o en el almacén. Si se marchitan todos, los riegas y sigues: <b>perder copihues no baja tu nota</b>. Cada acierto te da <b>monedas</b>.", arte: '<div class="cj-iconos">' + DDH.icono("copihue") + DDH.icono("moneda") + "</div>" },
      { t: "Tus ayudas", d: "<b>Ampolleta:</b> una pista (no descuenta puntaje).<br><b>Tijeras:</b> elimina una alternativa.<br><b>Herradura:</b> protege un copihue.<br><b>Refranero:</b> muestra la respuesta, pero ese desafío no suma puntaje.<br>Compra más en el <b>almacén de la Mari</b> con tus monedas.", arte: '<div class="cj-iconos">' + DDH.icono("pista") + DDH.icono("descarte") + DDH.icono("herradura") + DDH.icono("libro") + "</div>" },
      { t: "Tu nota y tus sellos", d: "Al terminar verás tu nota (1,0 a 7,0, con 60 % de exigencia) y tu nota por habilidad. Cuenta acertar al primer intento (100 %) o al segundo (50 %); el tiempo, las monedas y los copihues no influyen. Además, puedes ganar <b>sellos coleccionables</b>. ¡Lee con calma!", arte: DDH.icono("estrella") }
    ];
    paneles.forEach(function (p, i) {
      c.appendChild(el("div", { class: "cj-panel vineta" }, [
        el("div", { class: "cj-num", text: String(i + 1) }),
        el("div", { class: "cj-arte", html: p.arte }),
        el("div", { class: "cj-texto" }, [el("h3", { text: p.t }), el("p", { html: p.d })])
      ]));
    });
    DDH.abrirModal("¿Cómo se juega?", c, { clase: "modal-ancho" });
  };

  /* ---------- Créditos ---------- */
  DDH.creditos = function () {
    var c = el("div", { class: "creditos" });
    c.innerHTML =
      '<div class="cred-logos"><img src="assets/logo-lmb.png" alt="Insignia del Liceo Manuel Bulnes"><img src="assets/logo-slep.png" alt="Servicio Local de Educación Pública Valle Diguillín"></div>' +
      "<dl>" +
      "<dt>Una producción del</dt><dd>" + DDH.config.liceo + "</dd>" +
      "<dt>Idea y dirección pedagógica</dt><dd>" + DDH.config.profesor + " · " + DDH.config.asignatura + "</dd>" +
      "<dt>Para</dt><dd>Estudiantes de " + DDH.config.nivel + "</dd>" +
      "<dt>Personajes</dt><dd>Don Peiro y el elenco del barrio, ilustrados en SVG para este juego</dd>" +
      "<dt>Fuente de los dichos</dt><dd>«Refranes y dichos populares. Chile – 2006», Memoria Chilena (Biblioteca Nacional), y refranero hispánico de uso común</dd>" +
      "<dt>Tipografías</dt><dd>Archivo Black, Anton y Comic Relief (licencia SIL Open Font)</dd>" +
      "<dt>Versión</dt><dd>" + DDH.config.version + "</dd>" +
      "</dl>";
    c.appendChild(DDH.boton("Ver galería de personajes", { icono: "estrella", estilo: "amarillo", alClic: function () { DDH.cerrarModal(true); DDH.ir("galeria"); } }));
    DDH.abrirModal("Créditos", c);
  };

  /* ---------- Menú de pausa ---------- */
  DDH.menuPausa = function (alSalir) {
    var c = el("div", { class: "pausa" });
    var dpCaja = el("div", { class: "pausa-don" });
    c.appendChild(dpCaja);
    var botones = el("div", { class: "pausa-botones" });
    botones.appendChild(DDH.boton("Seguir jugando", { icono: "flecha", estilo: "amarillo", alClic: function () { DDH.cerrarModal(); } }));
    botones.appendChild(DDH.boton("Cómo jugar", { icono: "libro", alClic: function () { DDH.comoJugar(); } }));
    if (DDH.estado && DDH.Recompensas) {
      botones.appendChild(DDH.boton("Almacén de la Mari", { icono: "tienda", alClic: function () { DDH.Recompensas.abrirTienda(); } }));
      botones.appendChild(DDH.boton("Mi álbum de sellos", { icono: "album", alClic: function () { DDH.Recompensas.abrirAlbum(); } }));
    }
    botones.appendChild(DDH.botonSonido());
    var tam = el("div", { class: "pausa-tamano", role: "group", "aria-label": "Tamaño de la letra" }, [el("span", { text: "Letra:" })]);
    [[1, "A"], [1.12, "A+"], [1.25, "A++"]].forEach(function (t) {
      var b = el("button", { type: "button", class: "tam" + (DDH.prefs.texto === t[0] ? " activo" : ""), text: t[1], "aria-pressed": DDH.prefs.texto === t[0] ? "true" : "false" });
      b.addEventListener("click", function () {
        DDH.prefs.texto = t[0]; DDH.guardarPrefs(); DDH.aplicarTamanoTexto();
        DDH.$$(".tam", tam).forEach(function (x) { x.classList.remove("activo"); x.setAttribute("aria-pressed", "false"); });
        b.classList.add("activo"); b.setAttribute("aria-pressed", "true");
      });
      tam.appendChild(b);
    });
    botones.appendChild(tam);
    var ani = el("div", { class: "pausa-tamano pausa-anim", role: "group", "aria-label": "Animaciones" }, [el("span", { text: "Animaciones:" })]);
    [["auto", "Auto"], ["completa", "Completas"], ["liviana", "Livianas"]].forEach(function (t) {
      var activo = DDH.prefs.anim === t[0];
      var b = el("button", { type: "button", class: "tam" + (activo ? " activo" : ""), text: t[1], "aria-pressed": activo ? "true" : "false" });
      b.addEventListener("click", function () {
        DDH.prefs.anim = t[0]; DDH.guardarPrefs(); DDH.aplicarFluidez();
        DDH.$$(".tam", ani).forEach(function (x) { x.classList.remove("activo"); x.setAttribute("aria-pressed", "false"); });
        b.classList.add("activo"); b.setAttribute("aria-pressed", "true");
      });
      ani.appendChild(b);
    });
    botones.appendChild(ani);
    botones.appendChild(DDH.boton("Guardar y volver a la portada", { icono: "cerrar", estilo: "rojo", alClic: function () {
      DDH.guardarPartida(); DDH.cerrarModal(true);
      if (alSalir) alSalir();
      DDH.ir("portada", {}, { direccion: "atras" });
    } }));
    c.appendChild(botones);
    var m = DDH.abrirModal("Pausa", c, { clase: "modal-pausa" });
    var dp = DDH.DonPeiro.crear(dpCaja, { pose: "pensando", hervor: false });
    var g = el("div", { class: "globo cola-abajo pausa-globo", text: DDH.azar.uno([
      "Tranquilo, aquí te espero. «No por mucho madrugar amanece más temprano».",
      "Un descanso cae bien. Cuando quieras, seguimos.",
      "Pausa merecida. «Despacito por las piedras», como decía mi abuela.",
      "¿Un tecito? Yo aquí le guardo el lugar."
    ]) });
    dpCaja.insertBefore(g, dpCaja.firstChild);
    return m;
  };
})();
