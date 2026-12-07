/* =========================================================
   Del dicho al hecho · recompensas.js
   Vidas (copihues), rachas, monedas, almacén de ayudas,
   recuperación de copihues y sellos coleccionables.
   Nada de esto modifica la nota: es puramente recreativo.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var el = DDH.el;
  var T = "#1E140D";

  /* ---------- Íconos extra ---------- */
  var EXTRA = {
    tienda: '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><path d="M8 26 L12 10 H52 L56 26Z" fill="#C8312B" stroke="' + T + '" stroke-width="3"/><path d="M8 26 q6 6 12 0 q6 6 12 0 q6 6 12 0 q6 6 12 0" fill="#FFF8E6" stroke="' + T + '" stroke-width="3"/><rect x="12" y="30" width="40" height="26" fill="#E9C46A" stroke="' + T + '" stroke-width="3"/><rect x="18" y="36" width="12" height="20" fill="#8C5A34" stroke="' + T + '" stroke-width="2.5"/><rect x="35" y="36" width="12" height="10" fill="#DDEFF7" stroke="' + T + '" stroke-width="2.5"/></g></svg>',
    album: '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><rect x="8" y="8" width="48" height="48" rx="5" fill="#2F6690" stroke="' + T + '" stroke-width="3"/><circle cx="24" cy="24" r="9" fill="#F4C430" stroke="' + T + '" stroke-width="2.5"/><circle cx="42" cy="24" r="9" fill="#C8312B" stroke="' + T + '" stroke-width="2.5"/><circle cx="24" cy="42" r="9" fill="#8DBF5A" stroke="' + T + '" stroke-width="2.5"/><circle cx="42" cy="42" r="9" fill="#FFF8E6" stroke="' + T + '" stroke-width="2.5" stroke-dasharray="3 3"/></g></svg>',
    regadera: '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><path d="M14 26 H40 V52 H14Z" fill="#7FB3D5" stroke="' + T + '" stroke-width="3"/><path d="M40 32 L58 18" stroke="' + T + '" stroke-width="6" stroke-linecap="round"/><path d="M40 32 L58 18" stroke="#7FB3D5" stroke-width="3" stroke-linecap="round"/><path d="M14 30 C2 30 2 46 14 46" fill="none" stroke="' + T + '" stroke-width="3"/></g></svg>'
  };
  var iconoBase = DDH.icono;
  DDH.icono = function (n) { return EXTRA[n] || iconoBase(n); };

  function e() { return DDH.estado; }
  function hud() { return DDH.hudActual; }
  function refrescar() { var h = hud(); if (h && h.actualizar) h.actualizar(); }
  var MAX = function () { return DDH.config.vidasMax || 5; };

  /* ---------- Avisos breves ---------- */
  var pila = null;
  function aviso(texto, icono, clase) {
    if (!pila || !document.body.contains(pila)) { pila = el("div", { class: "avisos-fase5", role: "status", "aria-live": "polite" }); document.body.appendChild(pila); }
    var a = el("div", { class: "aviso-f5 " + (clase || "") }, [el("span", { class: "aviso-ico", html: DDH.icono(icono || "estrella") }), el("span", { text: texto })]);
    pila.appendChild(a);
    setTimeout(function () { a.classList.add("sale"); }, 2600);
    setTimeout(function () { a.remove(); }, 3200);
  }

  /* ---------- Vidas, ayudas y monedas ---------- */
  function ganarVida(n, motivo) {
    var x = e(); if (!x) return false;
    if (x.vidas >= MAX()) return false;
    x.vidas = Math.min(MAX(), x.vidas + (n || 1));
    x.vidasGanadas = (x.vidasGanadas || 0) + (n || 1);
    DDH.guardarPartida(); refrescar();
    DDH.sonar("exito");
    aviso("¡+" + (n || 1) + " copihue!" + (motivo ? " " + motivo : ""), "copihue", "vida");
    return true;
  }
  function ganarAyuda(clave, n, motivo) {
    var x = e(); if (!x) return;
    x.ayudas[clave] = (x.ayudas[clave] || 0) + (n || 1);
    DDH.guardarPartida(); refrescar();
    var a = DDH.AYUDAS.filter(function (y) { return y.clave === clave; })[0];
    aviso("¡+" + (n || 1) + " " + (a ? a.nombre.toLowerCase() : clave) + "!" + (motivo ? " " + motivo : ""), a ? a.icono : "estrella");
  }
  function ganarMonedas(n, motivo) {
    var x = e(); if (!x) return;
    var h = hud();
    if (h && h.sumarMonedas) h.sumarMonedas(n);
    else { x.monedas += n; x.monedasGanadas = (x.monedasGanadas || 0) + n; DDH.guardarPartida(); }
    if (motivo) aviso("+" + n + " monedas · " + motivo, "moneda");
  }

  /* ---------- Rachas y resolución de desafíos ----------
     acierto: 1 (1.er intento), 2 (2.º), 0 (sin acierto). */
  function alResolver(acierto, asistido) {
    var x = e(); if (!x) return;
    if (acierto === 1 && !asistido) {
      x.racha = (x.racha || 0) + 1;
      x.rachaMax = Math.max(x.rachaMax || 0, x.racha);
      if (x.ultimoFallo) x.levantadas = (x.levantadas || 0) + 1;
      x.ultimoFallo = false;
      if (x.racha % 5 === 0) {
        setTimeout(function () {
          if (!ganarVida(1, "Racha de " + x.racha + " al primer intento")) ganarMonedas(20, "racha de " + x.racha);
        }, 900);
      }
    } else {
      x.racha = 0;
      x.ultimoFallo = acierto === 0 && !asistido;
    }
    DDH.guardarPartida();
    setTimeout(function () { revisarSellos(false); }, 1200);
  }
  function romperRacha() { var x = e(); if (x) { x.racha = 0; DDH.guardarPartida(); } }

  /* ---------- Premio al terminar una etapa ---------- */
  function premioEtapa(n) {
    var x = e(); if (!x) return;
    x.premiosEtapa = x.premiosEtapa || {};
    if (x.premiosEtapa[n]) return;
    x.premiosEtapa[n] = true;
    setTimeout(function () { ganarVida(1, "por terminar la etapa " + n); }, 600);
    setTimeout(function () { ganarAyuda("pista", 1, "de regalo"); }, 1400);
    setTimeout(function () { revisarSellos(false); }, 2200);
  }

  /* =======================================================
     ALMACÉN DE LA MARI
     ======================================================= */
  var CATALOGO = [
    { clave: "pista", precio: 15, nombre: "Ampolleta", desc: "Una pista de Don Peiro. No revela la respuesta y no descuenta puntaje." },
    { clave: "descarte", precio: 25, nombre: "Tijeras", desc: "Elimina una alternativa incorrecta (nunca deja la respuesta servida)." },
    { clave: "herradura", precio: 20, nombre: "Herradura", desc: "Si fallas un desafío, protege tu copihue." },
    { clave: "vida", precio: 40, nombre: "Copihue", icono: "copihue", desc: "Una vida más (máximo 5)." },
    { clave: "comodin", precio: 60, nombre: "Refranero abierto", desc: "Comodín: Don Peiro te muestra la respuesta. El desafío queda como resuelto con ayuda y no suma puntaje." }
  ];
  function abrirTienda() {
    var x = e(); if (!x) return;
    var c = el("div", { class: "tienda" });
    var cab = el("div", { class: "tienda-cab" });
    var retrato = el("div", { class: "tienda-mari", html: DDH.Personajes.svg(Object.assign({}, DDH.Personajes.buscar("mari"), { expresion: "feliz", brazos: "saludo" }), {}) });
    var h = DDH.humor("tienda");
    var globo = el("div", { class: "globo cola-izq tienda-globo", text: h.texto });
    cab.appendChild(retrato); cab.appendChild(globo);
    c.appendChild(cab);
    var saldo = el("p", { class: "tienda-saldo" });
    c.appendChild(saldo);
    var lista = el("ul", { class: "tienda-lista" });
    c.appendChild(lista);
    function pintar() {
      saldo.innerHTML = DDH.icono("moneda") + "<b>" + x.monedas + "</b> monedas · " + DDH.icono("copihue") + "<b>" + x.vidas + "/" + MAX() + "</b>";
      lista.innerHTML = "";
      CATALOGO.forEach(function (it) {
        var a = DDH.AYUDAS.filter(function (y) { return y.clave === it.clave; })[0];
        var tiene = it.clave === "vida" ? x.vidas : (x.ayudas[it.clave] || 0);
        var lleno = it.clave === "vida" && x.vidas >= MAX();
        var li = el("li", { class: "tienda-item vineta" });
        li.appendChild(el("span", { class: "tienda-ico", html: DDH.icono(it.icono || (a ? a.icono : "estrella")) }));
        li.appendChild(el("div", { class: "tienda-txt" }, [el("b", { text: it.nombre + " · tienes " + tiene }), el("small", { text: it.desc })]));
        var b = DDH.boton(lleno ? "Completo" : it.precio + " $", { estilo: "amarillo", clase: "tienda-comprar", deshabilitado: lleno || x.monedas < it.precio, etiqueta: "Comprar " + it.nombre + " por " + it.precio + " monedas",
          alClic: function () {
            if (x.monedas < it.precio || lleno) return;
            x.monedas -= it.precio;
            x.compras = (x.compras || []).concat([{ clave: it.clave, precio: it.precio, fecha: new Date().toISOString() }]);
            if (it.clave === "vida") { x.vidas = Math.min(MAX(), x.vidas + 1); }
            else x.ayudas[it.clave] = (x.ayudas[it.clave] || 0) + 1;
            DDH.guardarPartida(); refrescar(); DDH.sonar("moneda");
            var r = DDH.humor("tienda"); globo.textContent = r.texto;
            pintar();
          } });
        li.appendChild(b);
        lista.appendChild(li);
      });
    }
    pintar();
    c.appendChild(el("p", { class: "tienda-nota", text: "Las monedas, los copihues y las ayudas no cambian tu nota. El Refranero abierto sí: el desafío en que lo uses queda sin puntaje." }));
    DDH.abrirModal("El almacén de la Mari", c, { clase: "modal-ancho modal-tienda" });
  }

  /* =======================================================
     RECUPERACIÓN DE COPIHUES (cuando se pierden todos)
     ======================================================= */
  function recuperar(alTerminar) {
    var x = e(); if (!x) return;
    var c = el("div", { class: "recupera" });
    var top = el("div", { class: "recupera-top" });
    var don = el("div", { class: "recupera-don" });
    var h = DDH.humor("recuperacion");
    top.appendChild(don);
    top.appendChild(el("div", { class: "globo cola-izq recupera-globo", text: h.texto }));
    c.appendChild(top);
    c.appendChild(el("p", { class: "recupera-inst", html: "Toca la <b>regadera</b> sobre cada copihue para que vuelva a florecer. <small>Perder copihues no baja tu nota: tu evaluación sigue tal como estaba.</small>" }));
    var jardin = el("div", { class: "recupera-jardin" });
    var regados = 0, total = DDH.config.vidasIniciales;
    var seguir = DDH.boton("¡Seguir con la evaluación!", { icono: "flecha", estilo: "amarillo", clase: "boton-grande", deshabilitado: true, alClic: function () {
      x.vidas = Math.max(x.vidas, total);
      x.recuperaciones = (x.recuperaciones || 0) + 1;
      DDH.guardarPartida(); refrescar();
      DDH.cerrarModal(true);
      var r = DDH.humor("recuperacion");
      aviso("¡Copihues recuperados! " + r.texto.split(".")[0] + ".", "copihue", "vida");
      if (alTerminar) alTerminar();
    } });
    for (var i = 0; i < total; i++) {
      (function (i) {
        var b = el("button", { type: "button", class: "recupera-flor", "aria-label": "Regar el copihue " + (i + 1) }, [
          el("span", { class: "rf-regadera", html: DDH.icono("regadera") }),
          el("span", { class: "rf-gotas", "aria-hidden": "true" }),
          el("span", { class: "rf-copihue copihue marchito", html: DDH.icono("copihue") })
        ]);
        b.addEventListener("click", function () {
          if (b.classList.contains("regado")) return;
          b.classList.add("regando"); DDH.sonar("papel");
          setTimeout(function () {
            b.classList.add("regado"); b.querySelector(".rf-copihue").classList.remove("marchito");
            b.setAttribute("aria-label", "Copihue " + (i + 1) + " florecido");
            DDH.sonar("sello");
            regados++;
            if (regados >= total) { seguir.disabled = false; seguir.classList.add("llama"); DDH.sonar("exito"); try { seguir.focus(); } catch (z) {} }
          }, 650);
        });
        jardin.appendChild(b);
      })(i);
    }
    c.appendChild(jardin);
    c.appendChild(el("div", { class: "final-botones" }, [seguir]));
    DDH.abrirModal("¡Plop! Se marchitaron tus copihues", c, { obligatorio: true, clase: "modal-plop modal-recupera" });
    var x2 = DDH.$(".modal-cerrar"); if (x2) x2.hidden = true;
    DDH.DonPeiro.crear(don, { pose: h.pose || "preocupado", hervor: false });
  }

  /* =======================================================
     SELLOS COLECCIONABLES
     ======================================================= */
  var SELLOS = [
    { id: "clavo", nombre: "¡Diste en el clavo!", desc: "Cinco respuestas seguidas al primer intento.", emblema: "clavo", color: "#C8312B", fondo: "#F4C430",
      cumple: function (x) { return (x.e.rachaMax || 0) >= 5; } },
    { id: "entendedor", nombre: "A buen entendedor…", desc: "Seis de las ocho parejas al primer intento.", emblema: "pista", color: "#2F6690", fondo: "#FFF3C4",
      cumple: function (x) { return x.h.interpretacion.primero >= 6; } },
    { id: "zorro", nombre: "Viejo zorro", desc: "Seis de las ocho historietas al primer intento.", emblema: "zorro", color: "#C2552D", fondo: "#FFE0C2",
      cumple: function (x) { return x.h.contexto.primero >= 6; } },
    { id: "lengua", nombre: "Sin pelos en la lengua", desc: "Los cuatro refranes mal dichos, corregidos sin el Refranero.", emblema: "bocina", color: "#7A4E9C", fondo: "#EBDDF5",
      cumple: function (x) { return x.h.correccion.primero + x.h.correccion.segundo === 4; } },
    { id: "querer", nombre: "Querer es poder", desc: "Buenos consejos en los seis desafíos de aplicar.", emblema: "corazon", color: "#C8312B", fondo: "#FFD9D2",
      cumple: function (x) { return x.h.aplicacion.primero + x.h.aplicacion.segundo === 6; } },
    { id: "nohaymal", nombre: "No hay mal que por bien no venga", desc: "Acertar al primer intento justo después de un desafío fallado.", emblema: "sol", color: "#E7AE22", fondo: "#FFF3C4",
      cumple: function (x) { return (x.e.levantadas || 0) > 0; } },
    { id: "prevenir", nombre: "Más vale prevenir que curar", desc: "Que una herradura te salve un copihue.", emblema: "paraguas", color: "#4F8A3C", fondo: "#DDEFD2",
      cumple: function (x) { return (x.e.herraduraSalvo || 0) > 0; } },
    { id: "poco", nombre: "Poco a poco se anda lejos", desc: "Completar las tres etapas de la revista.", emblema: "zapato", color: "#8C5A34", fondo: "#F2E2C9", final: true,
      cumple: function (x) { return (x.e.etapasCompletas || []).length >= 3; } },
    { id: "sigue", nombre: "El que la sigue, la consigue", desc: "Terminar la revista después de recuperar tus copihues.", emblema: "trofeo", color: "#2F6690", fondo: "#DDEFF7", final: true,
      cumple: function (x) { return (x.e.recuperaciones || 0) > 0; } },
    { id: "pajaro", nombre: "Más vale pájaro en mano", desc: "Terminar con 150 monedas o más guardadas.", emblema: "pajaro", color: "#3E7C8C", fondo: "#D8EEF1", final: true,
      cumple: function (x) { return x.e.monedas >= 150; } },
    { id: "maestro", nombre: "Maestro de los refranes", desc: "Nota final 6,0 o más.", emblema: "chupalla", color: "#1F3F66", fondo: "#F4C430", final: true,
      cumple: function (x) { return x.r.nota >= 6; } },
    { id: "diablo", nombre: "Más sabe el diablo por viejo", desc: "Completar tres partidas en este dispositivo.", emblema: "reloj", color: "#5C5C66", fondo: "#E8E4DC", final: true,
      cumple: function (x) { return (x.album.partidas || 0) >= 3; } }
  ];

  var CUSTOM = {
    zorro: '<path d="M22 30 L30 8 L42 26 L58 26 L70 8 L78 30 C84 44 76 62 50 80 C24 62 16 44 22 30Z" fill="#E07A4F" stroke="' + T + '" stroke-width="3.5" stroke-linejoin="round"/><path d="M34 56 C40 66 46 72 50 80 C54 72 60 66 66 56 C58 60 42 60 34 56Z" fill="#FFF8E6" stroke="' + T + '" stroke-width="3"/><circle cx="38" cy="42" r="4" fill="' + T + '"/><circle cx="62" cy="42" r="4" fill="' + T + '"/><path d="M33 38 l8 -2 M67 38 l-8 -2" stroke="' + T + '" stroke-width="2.5"/><circle cx="50" cy="74" r="4" fill="' + T + '"/><path d="M28 14 L32 24 M72 14 L68 24" stroke="#FFF8E6" stroke-width="3"/>',
    pajaro: '<path d="M18 74 C22 60 36 56 48 60 L82 62 C86 70 78 80 66 80 L30 82 C22 82 16 80 18 74Z" fill="#F2BE96" stroke="' + T + '" stroke-width="3.5" stroke-linejoin="round"/><path d="M34 60 C30 40 44 24 60 28 C72 30 78 42 72 54 C66 60 50 62 34 60Z" fill="#7FB3D5" stroke="' + T + '" stroke-width="3.5"/><path d="M72 36 L86 38 L74 44Z" fill="#F4C430" stroke="' + T + '" stroke-width="2.5"/><circle cx="64" cy="38" r="3.5" fill="' + T + '"/><path d="M44 44 C50 52 58 52 62 48" fill="none" stroke="' + T + '" stroke-width="2.5"/>',
    chupalla: '<ellipse cx="50" cy="66" rx="44" ry="13" fill="#E9C46A" stroke="' + T + '" stroke-width="3.5"/><path d="M24 66 C24 44 28 24 34 18 C44 14 56 14 66 18 C72 24 76 44 76 66Z" fill="#E9C46A" stroke="' + T + '" stroke-width="3.5"/><path d="M24 56 C40 62 60 62 76 56 L76 63 C60 69 40 69 24 63Z" fill="#C8312B"/><path d="M24 50 C40 56 60 56 76 50 L76 56 C60 62 40 62 24 56Z" fill="#FFF8E6"/><path d="M24 44 C40 50 60 50 76 44 L76 50 C60 56 40 56 24 50Z" fill="#2F6690"/>'
  };
  function emblema(nombre) {
    if (CUSTOM[nombre]) return '<svg x="34" y="34" width="52" height="52" viewBox="0 0 100 100"><g filter="url(#trazo1)">' + CUSTOM[nombre] + "</g></svg>";
    if (nombre === "pista") return DDH.icono("pista").replace('<svg ', '<svg x="36" y="34" width="48" height="48" ');
    return DDH.Utileria.svg(nombre).replace('<svg ', '<svg x="34" y="34" width="52" height="52" ');
  }
  function borde(r1, r2, n) {
    var d = "";
    for (var i = 0; i <= n * 2; i++) {
      var a = (Math.PI * i) / n, r = i % 2 ? r2 : r1;
      d += (i ? "L" : "M") + (60 + r * Math.cos(a)).toFixed(1) + " " + (60 + r * Math.sin(a)).toFixed(1) + " ";
    }
    return d + "Z";
  }
  var BORDE = borde(59, 55, 24);
  function selloSVG(s, op) {
    op = op || {};
    var id = "arco-" + s.id + (op.sufijo || "");
    var nombre = s.nombre.replace(/[¡!…]/g, "").toUpperCase();
    var largo = Math.min(148, 30 + nombre.length * 5.6);
    return '<svg viewBox="0 0 120 120" class="sello-svg' + (op.bloqueado ? " bloqueado" : "") + '" role="img" aria-label="Sello: ' + DDH.esc(s.nombre) + '">' +
      "<defs><path id=\"" + id + '" d="M10.5 60 A49.5 49.5 0 0 1 109.5 60"/></defs>' +
      '<g filter="url(#trazo1)">' +
      '<path d="' + BORDE + '" fill="' + s.color + '" stroke="' + T + '" stroke-width="2.5"/>' +
      '<circle cx="60" cy="60" r="43" fill="' + s.fondo + '" stroke="' + T + '" stroke-width="2.5"/>' +
      '<circle cx="60" cy="60" r="37" fill="none" stroke="' + s.color + '" stroke-width="2" stroke-dasharray="4 3"/>' +
      "</g>" +
      (op.bloqueado ? '<text x="60" y="76" text-anchor="middle" font-family="Titular, Arial Black" font-size="40" fill="' + T + '" opacity=".35">?</text>' : emblema(s.emblema)) +
      '<text font-family="Titular, Arial Black, sans-serif" font-size="8" fill="#FFF8E6" stroke="' + T + '" stroke-width="2" paint-order="stroke" dy="3"><textPath href="#' + id + '" startOffset="50%" text-anchor="middle" textLength="' + largo.toFixed(0) + '" lengthAdjust="spacingAndGlyphs">' + DDH.esc(op.bloqueado ? "¿¿¿ ??? ???" : nombre) + "</textPath></text>" +
'<path d="M36 90 Q60 100 84 90" fill="none" stroke="' + s.color + '" stroke-width="3" stroke-linecap="round"/>' +
      "</svg>";
  }

  function album() { return DDH.cargar("album", { sellos: {}, partidas: 0, partidasIds: [] }); }
  function datosSellos(final) {
    var x = e();
    var r = DDH.Puntaje.calcular(x);
    var h = {}; r.habilidades.forEach(function (k) { h[k.clave] = k; });
    return { e: x, r: r, h: h, album: album(), final: !!final };
  }
  var cola = [], mostrando = false;
  function revisarSellos(final, diferir) {
    var x = e(); if (!x || !x.plan) return [];
    x.sellos = x.sellos || [];
    var d = datosSellos(final), nuevos = [];
    SELLOS.forEach(function (s) {
      if (x.sellos.indexOf(s.id) !== -1) return;
      if (s.final && !final) return;
      var ok = false; try { ok = s.cumple(d); } catch (z) { ok = false; }
      if (ok) { x.sellos.push(s.id); nuevos.push(s); }
    });
    if (nuevos.length) {
      var a = album();
      nuevos.forEach(function (s) { if (!a.sellos[s.id]) a.sellos[s.id] = new Date().toISOString(); });
      DDH.guardar("album", a);
      DDH.guardarPartida();
      if (!diferir) mostrarSellos(nuevos);
    }
    return nuevos;
  }
  function mostrarSellos(l) {
    (l || []).forEach(function (s) { cola.push(s); });
    if (!mostrando) siguienteSello();
  }
  function siguienteSello() {
    var s = cola.shift();
    if (!s) { mostrando = false; return; }
    mostrando = true;
    var capa = el("div", { class: "sello-capa", role: "dialog", "aria-label": "Sello desbloqueado: " + s.nombre });
    var caja = el("div", { class: "sello-caja" });
    caja.appendChild(el("div", { class: "sello-tinta", "aria-hidden": "true" }));
    caja.appendChild(el("div", { class: "sello-grande-svg", html: selloSVG(s, { sufijo: "-anim" }) }));
    caja.appendChild(el("div", { class: "sello-pum", "aria-hidden": "true", html: DDH.onomatopeya("¡PUM!", { combo: { fondo: "#F4C430", letra: "#C8312B" }, giro: -10 }) }));
    var h = DDH.humor("sello");
    caja.appendChild(el("div", { class: "sello-texto" }, [
      el("span", { class: "cartucho", text: "¡Sello nuevo para tu álbum!" }),
      el("h2", { text: s.nombre }),
      el("p", { text: s.desc }),
      el("p", { class: "sello-don", text: "Don Peiro: «" + h.texto + "»" })
    ]));
    capa.appendChild(caja);
    document.body.appendChild(capa);
    DDH.sonar("sello");
    setTimeout(function () { DDH.sonar("exito"); DDH.confeti(capa, 40); }, 450);
    var cerrado = false;
    function cerrar() {
      if (cerrado) return; cerrado = true;
      capa.classList.add("sale");
      setTimeout(function () { capa.remove(); siguienteSello(); }, 380);
    }
    capa.addEventListener("click", cerrar);
    setTimeout(cerrar, 3800);
  }
  function abrirAlbum() {
    var a = album(), x = e();
    var c = el("div", { class: "album" });
    var n = SELLOS.filter(function (s) { return a.sellos[s.id]; }).length;
    c.appendChild(el("p", { class: "album-resumen", html: "<b>" + n + " de " + SELLOS.length + "</b> sellos coleccionados en este dispositivo · " + (a.partidas || 0) + " partida(s) completa(s)." }));
    var grid = el("ul", { class: "album-grid" });
    SELLOS.forEach(function (s) {
      var tiene = !!a.sellos[s.id];
      var deEsta = x && (x.sellos || []).indexOf(s.id) !== -1;
      grid.appendChild(el("li", { class: "album-item" + (tiene ? "" : " bloqueado") + (tiene && deEsta ? " nuevo" : "") }, [
        el("div", { class: "album-svg", html: selloSVG(s, { bloqueado: !tiene, sufijo: "-alb" }) }),
        el("b", { text: tiene ? s.nombre : "Sello por descubrir" }),
        el("small", { text: s.desc })
      ]));
    });
    c.appendChild(grid);
    DDH.abrirModal("Mi álbum de sellos", c, { clase: "modal-ancho modal-album" });
  }
  function registrarPartidaCompleta(x) {
    var a = album();
    a.partidasIds = a.partidasIds || [];
    if (a.partidasIds.indexOf(x.id) === -1) { a.partidasIds.push(x.id); a.partidas = (a.partidas || 0) + 1; DDH.guardar("album", a); }
  }

  DDH.Recompensas = {
    aviso: aviso,
    ganarVida: ganarVida,
    ganarAyuda: ganarAyuda,
    ganarMonedas: ganarMonedas,
    alResolver: alResolver,
    romperRacha: romperRacha,
    premioEtapa: premioEtapa,
    abrirTienda: abrirTienda,
    recuperar: recuperar,
    SELLOS: SELLOS,
    selloSVG: selloSVG,
    revisarSellos: revisarSellos,
    mostrarSellos: mostrarSellos,
    abrirAlbum: abrirAlbum,
    album: album,
    registrarPartidaCompleta: registrarPartidaCompleta
  };
})();
