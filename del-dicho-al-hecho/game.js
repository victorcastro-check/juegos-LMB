/* Del dicho al hecho · game.js · archivo generado con construir.js: edita los módulos en desarrollo/ */

/* ===== js/nucleo.js ===== */
/* =========================================================
   Del dicho al hecho · nucleo.js
   Espacio de nombres, azar con semilla, utilidades DOM/SVG,
   almacenamiento local y configuración general.
   ========================================================= */
(function () {
  "use strict";

  var DDH = (window.DDH = window.DDH || {});

  /* ---------- Configuración ---------- */
  DDH.config = {
    version: "1.1.0 · Fase 6 · informes por etapa",
    liceo: "Liceo Manuel Bulnes",
    profesor: "Prof. Víctor Castro",
    asignatura: "Lengua y Literatura",
    nivel: "1° Medio",
    cursos: ["7° Básico", "8° Básico","1° Medio A", "1° Medio B", "1° Medio C", "1° Medio D", "1° Medio E", "1° Medio F", "Soy profesor/profesora"],
    vidasIniciales: 3,
    vidasMax: 5,
    monedasIniciales: 0,
    ayudasIniciales: { pista: 2, descarte: 1, herradura: 1, comodin: 0 },
    exigencia: 60,
    etapas: [
      // items = ítems por ronda; cada capítulo tiene 3 rondas
      { n: 1, clave: "pares",    titulo: "Los pares de Don Peiro",   habilidad: "Interpretación",           items: 8,  unidad: "pares" },
      { n: 2, clave: "enredos",  titulo: "Los enredos de Don Peiro", habilidad: "Comprensión del contexto", items: 8,  unidad: "historietas" },
      { n: 3, clave: "desafios", titulo: "Los desafíos de Don Peiro", habilidad: "Completar, corregir y aplicar", items: 14, unidad: "desafíos" }
    ],
    rondas: [
      { n: 1, titulo: "Calentando motores", nivel: "Nivel fácil" },
      { n: 2, titulo: "¡Se pone bueno!",    nivel: "Nivel medio" },
      { n: 3, titulo: "La gran final",      nivel: "Nivel difícil" }
    ]
  };

  /* ---------- Azar con semilla (mulberry32) ---------- */
  function Azar(semilla) {
    this.semilla = semilla >>> 0;
    this.s = this.semilla || 1;
  }
  Azar.prototype.num = function () {
    var t = (this.s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  Azar.prototype.entre = function (a, b) { return a + this.num() * (b - a); };
  Azar.prototype.entero = function (a, b) { return Math.floor(this.entre(a, b + 1)); };
  Azar.prototype.uno = function (lista) { return lista[Math.floor(this.num() * lista.length)]; };
  Azar.prototype.mezclar = function (lista) {
    var a = lista.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(this.num() * (i + 1));
      var x = a[i]; a[i] = a[j]; a[j] = x;
    }
    return a;
  };
  Azar.prototype.varios = function (lista, n) { return this.mezclar(lista).slice(0, n); };
  /* Elige uno evitando los valores recientes, si es posible */
  Azar.prototype.unoEvitando = function (lista, evitar) {
    evitar = evitar || [];
    var libres = lista.filter(function (x) { return evitar.indexOf(x) === -1; });
    return this.uno(libres.length ? libres : lista);
  };
  DDH.Azar = Azar;
  DDH.nuevaSemilla = function () {
    var c = window.crypto && window.crypto.getRandomValues ? window.crypto.getRandomValues(new Uint32Array(1))[0] : 0;
    return ((Date.now() ^ c ^ Math.floor(Math.random() * 4294967296)) >>> 0) || 12345;
  };
  DDH.azar = new Azar(DDH.nuevaSemilla());

  /* ---------- Utilidades DOM ---------- */
  DDH.el = function (etiqueta, atributos, hijos) {
    var e = document.createElement(etiqueta);
    if (atributos) {
      for (var k in atributos) {
        if (!Object.prototype.hasOwnProperty.call(atributos, k)) continue;
        var v = atributos[k];
        if (v === null || v === undefined || v === false) continue;
        if (k === "class") e.className = v;
        else if (k === "html") e.innerHTML = v;
        else if (k === "text") e.textContent = v;
        else if (k.slice(0, 2) === "on" && typeof v === "function") e.addEventListener(k.slice(2), v);
        else e.setAttribute(k, v === true ? "" : v);
      }
    }
    if (hijos) {
      (Array.isArray(hijos) ? hijos : [hijos]).forEach(function (h) {
        if (h === null || h === undefined || h === false) return;
        e.appendChild(typeof h === "string" ? document.createTextNode(h) : h);
      });
    }
    return e;
  };
  DDH.$ = function (sel, raiz) { return (raiz || document).querySelector(sel); };
  DDH.$$ = function (sel, raiz) { return Array.prototype.slice.call((raiz || document).querySelectorAll(sel)); };
  DDH.esc = function (t) {
    return String(t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  DDH.esperar = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  DDH.movimientoReducido = function () {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  };
  /* Convierte una cadena SVG en nodo */
  DDH.svg = function (cadena) {
    var t = document.createElement("template");
    t.innerHTML = cadena.trim();
    return t.content.firstChild;
  };

  /* ---------- Almacenamiento local seguro ---------- */
  var PREF = "ddh_";
  DDH.guardar = function (clave, valor) {
    try { localStorage.setItem(PREF + clave, JSON.stringify(valor)); return true; } catch (e) { return false; }
  };
  DDH.cargar = function (clave, porDefecto) {
    try {
      var v = localStorage.getItem(PREF + clave);
      return v === null ? porDefecto : JSON.parse(v);
    } catch (e) { return porDefecto; }
  };
  DDH.borrar = function (clave) { try { localStorage.removeItem(PREF + clave); } catch (e) {} };

  /* ---------- Estado de la partida ---------- */
  DDH.estado = null;
  /* Identificador único de partida: DDH-AAAAMMDD-HHMM-XXXX */
  DDH.idPartida = function (semilla, fecha) {
    var f = fecha || new Date(), p = function (n) { return String(n).padStart(2, "0"); };
    var sufijo = ((semilla >>> 0) ^ (Date.now() & 0xfffff)).toString(36).toUpperCase().replace(/[^0-9A-Z]/g, "").slice(-4).padStart(4, "0");
    return "DDH-" + f.getFullYear() + p(f.getMonth() + 1) + p(f.getDate()) + "-" + p(f.getHours()) + p(f.getMinutes()) + "-" + sufijo;
  };
  /* Historial de partidas (anti-repetición): se guardan las últimas 10 */
  DDH.historial = function () { return DDH.cargar("historial", []); };
  /* opciones: { modo: "evaluada" | "practica", sesion: { codigo, curso } } */
  DDH.nuevaPartida = function (jugador, opciones) {
    opciones = opciones || {};
    var c = DDH.config;
    var semilla = DDH.nuevaSemilla();
    var hist = DDH.historial();
    var previo = hist.length ? hist[hist.length - 1] : null;
    var plan = DDH.Plan.crear(DDH.Plan.bancoActual(), semilla, previo);
    var id = DDH.idPartida(semilla);
    hist.push({ id: id, fecha: new Date().toISOString(), items: plan.items, refranes: plan.refranes });
    while (hist.length > 10) hist.shift();
    DDH.guardar("historial", hist);
    DDH.estado = {
      id: id,
      version: 5,
      semilla: semilla,
      plan: plan,
      modo: opciones.modo === "evaluada" ? "evaluada" : "practica",
      sesion: opciones.modo === "evaluada" ? (opciones.sesion || null) : null,
      tokenEnvio: DDH.nuevoToken ? DDH.nuevoToken() : String(semilla),
      jugador: jugador,
      inicio: new Date().toISOString(),
      etapa: 1,
      etapasCompletas: [],
      vidas: c.vidasIniciales,
      monedas: c.monedasIniciales,
      monedasGanadas: 0,
      copihuesPerdidos: 0,
      recuperaciones: 0,
      racha: 0,
      sellos: [],
      ayudas: JSON.parse(JSON.stringify(c.ayudasIniciales)),
      ronda: 1,
      rondasCompletas: {},
      progreso: 0,
      escena: "indice"
    };
    DDH.guardarPartida();
    return DDH.estado;
  };
  DDH.guardarPartida = function () { if (DDH.estado) DDH.guardar("partida", DDH.estado); };
  DDH.hayPartidaGuardada = function () {
    var p = DDH.cargar("partida", null);
    return !!(p && p.jugador && p.plan && p.version === 5 && !(p.envio && p.envio.estado === "confirmado"));
  };
  DDH.continuarPartida = function () {
    DDH.estado = DDH.cargar("partida", null);
    return DDH.estado;
  };

  /* ---------- Modo docente: agregar #docente a la dirección ---------- */
  DDH.docente = /docente/.test(location.hash || "");

  /* ---------- Preferencias ---------- */
  DDH.prefs = DDH.cargar("prefs", { sonido: false, texto: 1 });
  DDH.guardarPrefs = function () { DDH.guardar("prefs", DDH.prefs); };
  /* ---------- Fluidez de las animaciones ----------
     prefs.anim: "auto" | "completa" | "liviana".
     En "auto" se mide la fluidez real la primera vez que se animan
     viñetas; si el equipo no alcanza ~40 cuadros por segundo, pasa
     al modo liviano (sin trazo a mano en lo que se mueve). */
  DDH.prefs.anim = DDH.prefs.anim || "auto";
  DDH.esLiviano = function () {
    if (DDH.prefs.anim === "liviana") return true;
    if (DDH.prefs.anim === "completa") return false;
    var f = DDH.cargar("fluidez", null);
    if (f) return f === "liviana";
    return !!(navigator.deviceMemory && navigator.deviceMemory <= 2);
  };
  DDH.aplicarFluidez = function () {
    document.documentElement.classList.toggle("liviano", DDH.esLiviano());
  };
  var midiendo = false, mediciones = 0;
  DDH.medirFluidez = function () {
    if (midiendo || DDH.prefs.anim !== "auto" || DDH.cargar("fluidez", null) || mediciones >= 3) return;
    if (document.visibilityState === "hidden" || !window.requestAnimationFrame) return;
    midiendo = true; mediciones++;
    var cuadros = [], antes = 0, inicio = 0;
    function paso(t) {
      if (!inicio) { inicio = antes = t; return requestAnimationFrame(paso); }
      cuadros.push(t - antes); antes = t;
      if (t - inicio < 1400) return requestAnimationFrame(paso);
      midiendo = false;
      if (cuadros.length < 10 || document.visibilityState === "hidden") return;
      var orden = cuadros.slice().sort(function (a, b) { return a - b; });
      var mediana = orden[Math.floor(orden.length / 2)];
      var lentos = cuadros.filter(function (c) { return c > 34; }).length / cuadros.length;
      if (mediana > 25 || lentos > 0.3) { DDH.guardar("fluidez", "liviana"); DDH.aplicarFluidez(); }
      else if (mediciones >= 2) DDH.guardar("fluidez", "completa");
    }
    requestAnimationFrame(paso);
  };
  DDH.aplicarTamanoTexto = function () {
    document.documentElement.style.setProperty("--escala-texto", DDH.prefs.texto || 1);
  };
})();
;

/* ===== js/sonido.js ===== */
/* =========================================================
   Del dicho al hecho · sonido.js
   Efectos sintetizados con Web Audio (sin archivos externos).
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var ctx = null;

  function contexto() {
    if (!ctx) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tono(frec, dur, tipo, vol, retraso, frecFinal) {
    var c = contexto(); if (!c) return;
    var t0 = c.currentTime + (retraso || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = tipo || "triangle";
    o.frequency.setValueAtTime(frec, t0);
    if (frecFinal) o.frequency.exponentialRampToValueAtTime(frecFinal, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.18, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  function ruido(dur, vol, desde, hasta, retraso) {
    var c = contexto(); if (!c) return;
    var t0 = c.currentTime + (retraso || 0);
    var n = Math.floor(c.sampleRate * dur);
    var b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = c.createBufferSource(); s.buffer = b;
    var f = c.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 0.8;
    f.frequency.setValueAtTime(desde, t0);
    f.frequency.exponentialRampToValueAtTime(hasta, t0 + dur);
    var g = c.createGain(); g.gain.value = vol || 0.25;
    s.connect(f); f.connect(g); g.connect(c.destination);
    s.start(t0);
  }

  var efectos = {
    clic:     function () { tono(660, 0.07, "square", 0.07); tono(990, 0.05, "triangle", 0.06, 0.03); },
    pagina:   function () { ruido(0.38, 0.35, 600, 3800); ruido(0.18, 0.15, 3000, 900, 0.25); },
    moneda:   function () { tono(988, 0.09, "square", 0.08); tono(1319, 0.28, "square", 0.08, 0.08); },
    vida:     function () { tono(392, 0.16, "sawtooth", 0.08, 0, 300); tono(294, 0.32, "sawtooth", 0.08, 0.15, 180); },
    ayuda:    function () { [523, 659, 784].forEach(function (f, i) { tono(f, 0.14, "triangle", 0.12, i * 0.07); }); },
    boing:    function () { tono(180, 0.35, "sine", 0.22, 0, 520); },
    exito:    function () { [523, 659, 784, 1047].forEach(function (f, i) { tono(f, 0.2, "triangle", 0.13, i * 0.09); }); },
    error:    function () { tono(220, 0.18, "square", 0.08, 0, 160); tono(160, 0.25, "square", 0.08, 0.14, 110); },
    plop:     function () { tono(500, 0.12, "sine", 0.22, 0, 120); },
    sorpresa: function () { tono(300, 0.25, "triangle", 0.15, 0, 900); },
    risa:     function () { [0, 0.13, 0.26].forEach(function (r) { tono(620, 0.09, "triangle", 0.1, r, 480); }); },
    carta:    function () { ruido(0.09, 0.28, 2400, 900); tono(260, 0.05, "triangle", 0.05, 0.02, 180); },
    papel:    function () { ruido(0.16, 0.18, 3200, 1400); },
    barajar:  function () { for (var i = 0; i < 8; i++) ruido(0.05, 0.2, 2600 + Math.random() * 1200, 1200, i * 0.07); },
    sello:    function () { tono(120, 0.16, "sine", 0.35, 0, 60); ruido(0.08, 0.3, 900, 300); },
    sello_mal:function () { tono(150, 0.18, "square", 0.08, 0, 90); ruido(0.07, 0.25, 700, 250); },
    tecla:    function () { tono(1400 + Math.random() * 300, 0.025, "square", 0.025); }
  };

  DDH.sonar = function (nombre) {
    if (!DDH.prefs.sonido) return;
    try { if (efectos[nombre]) efectos[nombre](); } catch (e) {}
  };
  DDH.alternarSonido = function () {
    DDH.prefs.sonido = !DDH.prefs.sonido;
    DDH.guardarPrefs();
    if (DDH.prefs.sonido) { contexto(); DDH.sonar("ayuda"); }
    document.documentElement.classList.toggle("con-sonido", DDH.prefs.sonido);
    DDH.$$("[data-boton-sonido]").forEach(DDH.pintarBotonSonido);
    return DDH.prefs.sonido;
  };
  DDH.pintarBotonSonido = function (b) {
    b.setAttribute("aria-pressed", DDH.prefs.sonido ? "true" : "false");
    var et = b.querySelector(".boton-texto");
    if (et) et.textContent = DDH.prefs.sonido ? "Sonido: sí" : "Sonido: no";
    b.classList.toggle("apagado", !DDH.prefs.sonido);
  };
})();
;

/* ===== js/arte/efectos.js ===== */
/* =========================================================
   Del dicho al hecho · arte/efectos.js
   Onomatopeyas, estallidos, rotulación de títulos, íconos de
   interfaz y elementos gráficos de historieta (todo SVG local).
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var T = "#1E140D";

  /* ---------- Estallido (polígono de puntas) ---------- */
  function puntas(cx, cy, rx, ry, n, prof, az) {
    az = az || DDH.azar;
    var p = [];
    for (var i = 0; i < n * 2; i++) {
      var a = (Math.PI * i) / n - Math.PI / 2;
      var ext = i % 2 === 0;
      var k = ext ? 1 + az.entre(-0.08, 0.12) : 1 - prof + az.entre(-0.05, 0.05);
      p.push((cx + Math.cos(a) * rx * k).toFixed(1) + "," + (cy + Math.sin(a) * ry * k).toFixed(1));
    }
    return p.join(" ");
  }
  DDH.puntas = puntas;

  var COMBOS_ONO = [
    { fondo: "#F4C430", letra: "#C8312B" },
    { fondo: "#FFF8E6", letra: "#2F6690" },
    { fondo: "#C8312B", letra: "#F4C430" },
    { fondo: "#8DBF5A", letra: "#FFF8E6" },
    { fondo: "#7FB3D5", letra: "#F4C430" },
    { fondo: "#D99A2B", letra: "#FFF8E6" }
  ];

  /* Onomatopeya ilustrada. opciones: {combo, giro, forma:'estallido'|'nube'} */
  DDH.onomatopeya = function (texto, op) {
    op = op || {};
    var az = op.azar || DDH.azar;
    var c = op.combo || az.uno(COMBOS_ONO);
    var giro = op.giro !== undefined ? op.giro : az.entre(-14, 10);
    var largo = texto.length;
    var tam = largo <= 4 ? 52 : largo <= 6 ? 44 : 36;
    var forma = op.forma === "nube"
      ? '<path d="M38 70 C20 40 60 18 85 34 C100 8 150 10 160 36 C190 22 214 52 196 76 C220 96 190 128 160 114 C146 136 96 136 84 116 C50 132 18 100 38 70 Z" fill="' + c.fondo + '" stroke="' + T + '" stroke-width="5" stroke-linejoin="round"/>'
      : '<polygon points="' + puntas(110, 72, 104, 66, op.n || 14, 0.3, az) + '" fill="' + c.fondo + '" stroke="' + T + '" stroke-width="5" stroke-linejoin="round"/>' +
        '<polygon points="' + puntas(110, 72, 104, 66, op.n || 14, 0.3, az) + '" fill="url(#pt-tinta)" opacity=".12"/>';
    return '<svg class="onomatopeya" viewBox="0 0 220 144" role="img" aria-label="' + DDH.esc(texto) + '">' +
      '<g transform="rotate(' + giro.toFixed(1) + ' 110 72)" filter="url(#trazo1)">' + forma +
      '<text x="114" y="' + (76 + tam * 0.36) + '" text-anchor="middle" font-family="Titular, Arial Black, sans-serif" font-size="' + tam + '" fill="' + T + '" transform="skewX(-8)">' + DDH.esc(texto) + '</text>' +
      '<text x="110" y="' + (72 + tam * 0.36) + '" text-anchor="middle" font-family="Titular, Arial Black, sans-serif" font-size="' + tam + '" fill="' + c.letra + '" stroke="' + T + '" stroke-width="3" paint-order="stroke" transform="skewX(-8)">' + DDH.esc(texto) + '</text>' +
      '</g></svg>';
  };

  /* Lanza una onomatopeya animada sobre un contenedor */
  DDH.lanzarOnomatopeya = function (contenedor, texto, op) {
    op = op || {};
    var d = DDH.el("div", { class: "ono-flotante", html: DDH.onomatopeya(texto, op) });
    d.style.left = (op.x !== undefined ? op.x : 50) + "%";
    d.style.top = (op.y !== undefined ? op.y : 40) + "%";
    if (op.ancho) d.style.width = op.ancho;
    contenedor.appendChild(d);
    setTimeout(function () { d.remove(); }, op.dura || 1300);
    return d;
  };

  /* ---------- Rotulación del título de la revista ---------- */
  DDH.titular = function (lineas, op) {
    op = op || {};
    var relleno = op.relleno || "#F4C430";
    var sombra = op.sombra || "#C8312B";
    var ancho = op.ancho || 600;
    var alto = lineas.length * 92 + 20;
    var s = '<svg class="titular" viewBox="0 0 ' + ancho + " " + alto + '" role="img" aria-label="' + DDH.esc(lineas.join(" ")) + '"><g filter="url(#trazo1)">';
    lineas.forEach(function (l, i) {
      var y = 84 + i * 90;
      var tl = Math.min(ancho - 30, l.length * 46);
      var x = (ancho - tl) / 2;
      var attrs = 'font-family="Titular, Arial Black, sans-serif" font-size="82" textLength="' + tl + '" lengthAdjust="spacingAndGlyphs"';
      s += '<text x="' + (x + 9) + '" y="' + (y + 9) + '" ' + attrs + ' fill="' + T + '" stroke="' + T + '" stroke-width="12" stroke-linejoin="round">' + DDH.esc(l) + "</text>";
      s += '<text x="' + (x + 5) + '" y="' + (y + 5) + '" ' + attrs + ' fill="' + sombra + '" stroke="' + T + '" stroke-width="9" stroke-linejoin="round" paint-order="stroke">' + DDH.esc(l) + "</text>";
      s += '<text x="' + x + '" y="' + y + '" ' + attrs + ' fill="' + relleno + '" stroke="' + T + '" stroke-width="7" stroke-linejoin="round" paint-order="stroke">' + DDH.esc(l) + "</text>";
      s += '<text x="' + x + '" y="' + y + '" ' + attrs + ' fill="url(#pt-blanco)" opacity=".55" style="clip-path: inset(0 0 55% 0)">' + DDH.esc(l) + "</text>";
    });
    return s + "</g></svg>";
  };

  /* ---------- Íconos de interfaz ---------- */
  var ICONOS = {
    copihue:
      '<svg viewBox="0 0 64 64" class="ico ico-copihue"><g filter="url(#trazo1)">' +
      '<path d="M32 4 C30 10 33 13 32 18" fill="none" stroke="#3E6B2E" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M33 9 C42 4 50 8 52 14 C44 16 38 14 33 9Z" fill="#4F8A3C" stroke="' + T + '" stroke-width="2.5"/>' +
      '<path class="copihue-flor" d="M32 17 C20 18 15 30 14 46 C13 52 19 58 22 54 C24 59 29 60 32 55 C35 60 40 59 42 54 C45 58 51 52 50 46 C49 30 44 18 32 17Z" fill="#C8312B" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M32 20 C29 32 28 44 28 54 M32 20 C36 32 37 44 37 54" fill="none" stroke="' + T + '" stroke-width="1.6" opacity=".55"/>' +
      '<path d="M22 26 C19 34 18 40 18 46" stroke="#FFF8E6" stroke-width="3" stroke-linecap="round" opacity=".7" fill="none"/>' +
      '<path d="M32 17 C20 18 15 30 14 46 C13 52 19 58 22 54 C24 59 29 60 32 55 C35 60 40 59 42 54 C45 58 51 52 50 46 C49 30 44 18 32 17Z" fill="url(#pt-tinta)" opacity=".18" style="clip-path: inset(0 0 0 55%)"/>' +
      "</g></svg>",
    moneda:
      '<svg viewBox="0 0 64 64" class="ico ico-moneda"><g filter="url(#trazo1)">' +
      '<ellipse cx="34" cy="35" rx="25" ry="25" fill="' + T + '"/>' +
      '<circle cx="31" cy="31" r="25" fill="#F4C430" stroke="' + T + '" stroke-width="3.2"/>' +
      '<circle cx="31" cy="31" r="18" fill="#E7AE22" stroke="' + T + '" stroke-width="2"/>' +
      '<text x="31" y="40" text-anchor="middle" font-family="Titular, Arial Black, sans-serif" font-size="22" fill="#FFF3B0" stroke="' + T + '" stroke-width="2.4" paint-order="stroke">$</text>' +
      '<path d="M15 22 C18 15 24 11 30 10" stroke="#FFF8E6" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
      "</g></svg>",
    pista:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)">' +
      '<path d="M32 6 C18 6 11 17 13 28 C14 35 20 39 22 45 L42 45 C44 39 50 35 51 28 C53 17 46 6 32 6Z" fill="#F4C430" stroke="' + T + '" stroke-width="3.2"/>' +
      '<rect x="22" y="45" width="20" height="11" rx="3" fill="#9AA3A8" stroke="' + T + '" stroke-width="3"/>' +
      '<path d="M24 50 H40" stroke="' + T + '" stroke-width="2"/>' +
      '<path d="M26 40 C26 30 30 26 32 22 C34 26 38 30 38 40" fill="none" stroke="#C8312B" stroke-width="2.5"/>' +
      '<path d="M20 16 C22 12 26 10 30 10" stroke="#FFF8E6" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<path d="M4 18 L10 20 M60 18 L54 20 M32 0 V2" stroke="' + T + '" stroke-width="3" stroke-linecap="round"/>' +
      "</g></svg>",
    descarte:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)">' +
      '<path d="M16 8 L44 44 M48 8 L20 44" stroke="' + T + '" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M16 8 L44 44 M48 8 L20 44" stroke="#C9D1D6" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="18" cy="50" r="9" fill="#C8312B" stroke="' + T + '" stroke-width="3"/><circle cx="18" cy="50" r="3.5" fill="#FFF8E6" stroke="' + T + '" stroke-width="2"/>' +
      '<circle cx="46" cy="50" r="9" fill="#C8312B" stroke="' + T + '" stroke-width="3"/><circle cx="46" cy="50" r="3.5" fill="#FFF8E6" stroke="' + T + '" stroke-width="2"/>' +
      '<circle cx="32" cy="26" r="3" fill="' + T + '"/>' +
      "</g></svg>",
    herradura:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)">' +
      '<path d="M14 54 L12 30 C11 16 21 7 32 7 C43 7 53 16 52 30 L50 54 L40 54 L41 30 C41 23 37 18 32 18 C27 18 23 23 23 30 L24 54 Z" fill="#9AA3A8" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<circle cx="17" cy="44" r="2.2" fill="' + T + '"/><circle cx="15.5" cy="33" r="2.2" fill="' + T + '"/><circle cx="20" cy="21" r="2.2" fill="' + T + '"/>' +
      '<circle cx="47" cy="44" r="2.2" fill="' + T + '"/><circle cx="48.5" cy="33" r="2.2" fill="' + T + '"/><circle cx="44" cy="21" r="2.2" fill="' + T + '"/>' +
      '<path d="M18 26 C19 18 25 12 31 11" stroke="#FFF8E6" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      "</g></svg>",
    pausa:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><rect x="17" y="13" width="11" height="38" rx="3" fill="#FFF8E6" stroke="' + T + '" stroke-width="3.5"/><rect x="36" y="13" width="11" height="38" rx="3" fill="#FFF8E6" stroke="' + T + '" stroke-width="3.5"/></g></svg>',
    sonido:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><path d="M8 24 H20 L34 12 V52 L20 40 H8 Z" fill="#FFF8E6" stroke="' + T + '" stroke-width="3.5" stroke-linejoin="round"/><path class="onda" d="M42 22 C47 27 47 37 42 42 M48 16 C57 25 57 39 48 48" fill="none" stroke="' + T + '" stroke-width="3.5" stroke-linecap="round"/><path class="tachado" d="M42 22 L58 42 M58 22 L42 42" stroke="#C8312B" stroke-width="5" stroke-linecap="round"/></g></svg>',
    libro:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><path d="M6 14 C16 10 26 11 32 16 C38 11 48 10 58 14 V52 C48 48 38 49 32 54 C26 49 16 48 6 52Z" fill="#FFF8E6" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/><path d="M32 16 V54" stroke="' + T + '" stroke-width="3"/><path d="M12 22 C17 20 22 20 26 22 M12 30 C17 28 22 28 26 30 M38 22 C43 20 48 20 52 22 M38 30 C43 28 48 28 52 30" stroke="' + T + '" stroke-width="2" fill="none"/></g></svg>',
    estrella:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><path d="M32 4 L40 23 L60 24 L44 37 L50 58 L32 46 L14 58 L20 37 L4 24 L24 23 Z" fill="#F4C430" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/></g></svg>',
    cerrar:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><path d="M16 16 L48 48 M48 16 L16 48" stroke="' + T + '" stroke-width="9" stroke-linecap="round"/><path d="M16 16 L48 48 M48 16 L16 48" stroke="#FFF8E6" stroke-width="4" stroke-linecap="round"/></g></svg>',
    flecha:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><path d="M8 26 H36 V12 L58 32 L36 52 V38 H8 Z" fill="#F4C430" stroke="' + T + '" stroke-width="3.5" stroke-linejoin="round"/></g></svg>',
    corazon:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><path d="M32 54 C14 40 6 31 6 21 C6 12 13 7 20 7 C26 7 30 11 32 15 C34 11 38 7 44 7 C51 7 58 12 58 21 C58 31 50 40 32 54 Z" fill="#C8312B" stroke="#1E140D" stroke-width="3.4" stroke-linejoin="round"/><path d="M15 19 C16 15 19 13 22 13" stroke="#FFF8E6" stroke-width="3" fill="none" stroke-linecap="round"/></g></svg>',
    lapiz:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><path d="M12 52 L16 38 L44 10 L54 20 L26 48 Z" fill="#C8312B" stroke="#1E140D" stroke-width="3.4" stroke-linejoin="round"/><path d="M12 52 L16 38 L26 48 Z" fill="#F2D3A0" stroke="#1E140D" stroke-width="3" stroke-linejoin="round"/><path d="M40 14 L50 24" stroke="#1E140D" stroke-width="3"/></g></svg>',
    reloj:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><circle cx="32" cy="34" r="23" fill="#FFF8E6" stroke="#1E140D" stroke-width="3.6"/><path d="M32 20 V34 L42 40" stroke="#C8312B" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="26" y="4" width="12" height="7" rx="2" fill="#E9C46A" stroke="#1E140D" stroke-width="3"/></g></svg>'
  };
  DDH.icono = function (nombre) { return ICONOS[nombre] || ""; };

  /* ---------- Líneas de movimiento / brillos ---------- */
  DDH.brillos = function (n, az) {
    az = az || DDH.azar;
    var s = "";
    for (var i = 0; i < n; i++) {
      var x = az.entre(5, 95), y = az.entre(5, 90), r = az.entre(6, 13);
      s += '<path d="M' + x + " " + (y - r) + " L" + (x + r * 0.25) + " " + (y - r * 0.25) + " L" + (x + r) + " " + y + " L" + (x + r * 0.25) + " " + (y + r * 0.25) + " L" + x + " " + (y + r) + " L" + (x - r * 0.25) + " " + (y + r * 0.25) + " L" + (x - r) + " " + y + " L" + (x - r * 0.25) + " " + (y - r * 0.25) + 'Z" fill="#FFF3B0" stroke="' + T + '" stroke-width="1.6"/>';
    }
    return s;
  };

  /* Confeti para celebraciones */
  DDH.confeti = function (contenedor, n) {
    var colores = ["#F4C430", "#C8312B", "#2F6690", "#4F8A3C", "#D99A2B", "#FFF8E6"];
    for (var i = 0; i < (n || 26); i++) {
      var p = DDH.el("i", { class: "confeti" });
      p.style.left = Math.random() * 100 + "%";
      p.style.background = colores[i % colores.length];
      p.style.animationDelay = Math.random() * 0.4 + "s";
      p.style.animationDuration = 1.2 + Math.random() * 1.1 + "s";
      p.style.setProperty("--giro", (Math.random() * 720 - 360) + "deg");
      p.style.setProperty("--deriva", (Math.random() * 120 - 60) + "px");
      contenedor.appendChild(p);
      (function (q) { setTimeout(function () { q.remove(); }, 2600); })(p);
    }
  };
})();
;

/* ===== js/arte/don-peiro.js ===== */
/* =========================================================
   Del dicho al hecho · arte/don-peiro.js
   ---------------------------------------------------------
   DON PEIRO — conductor del juego.
   Módulo gráfico independiente: para reemplazar al personaje
   basta con sustituir este archivo manteniendo la misma API:

     var dp = DDH.DonPeiro.crear(contenedor, { pose, tamano });
     dp.pose("celebrando");   // cambia de pose con animación
     dp.hablar(true|false);   // boca y bigote en movimiento
     dp.mirar(x, y);          // dirige las pupilas (-1..1)
     dp.destruir();

   Poses: explicando, pensando, celebrando, sorprendido,
          preocupado, riendose, senalando, aconsejando, saludando
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;

  var T = "#1E140D";          // tinta
  var PIEL = "#F2BE96";
  var PIEL_SOMBRA = "#DE9C76";
  var NARIZ = "#E58B70";
  var CANA = "#F1EEE6";       // bigote y cejas canosas
  var CANA_SOMBRA = "#BDB6A8";
  var MANTA = "#C2552D";
  var MANTA_OSC = "#93391C";
  var CHALECO = "#2F4F7F";
  var PANTALON = "#4A3A2A";
  var PAJA = "#E9C46A";

  /* ---------- Piezas básicas ---------- */

  // Tubo con contorno (mangas y piernas)
  function tubo(puntos, ancho, color) {
    var d = "M" + puntos.map(function (p) { return p[0] + " " + p[1]; }).join(" L");
    return '<path d="' + d + '" fill="none" stroke="' + T + '" stroke-width="' + (ancho + 7) + '" stroke-linecap="round" stroke-linejoin="round"/>' +
           '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + ancho + '" stroke-linecap="round" stroke-linejoin="round"/>';
  }

  // Mano dibujada en coordenadas locales (dedos hacia -y)
  function mano(tipo) {
    var dedos;
    if (tipo === "abierta") dedos = [[-7, -3, -11, -19], [-2, -6, -3, -23], [3, -6, 4, -22], [8, -3, 12, -17], [-10, 3, -19, -4]];
    else if (tipo === "indice") dedos = [[0, -6, 0, -29], [-10, 2, -15, -6]];
    else dedos = [[-10, 2, -14, -6]]; // puño con pulgar
    var negro = "", piel = "";
    dedos.forEach(function (f) {
      var p = "M" + f[0] + " " + f[1] + " L" + f[2] + " " + f[3];
      negro += '<path d="' + p + '" stroke="' + T + '" stroke-width="11" stroke-linecap="round"/>';
      piel += '<path d="' + p + '" stroke="' + PIEL + '" stroke-width="6" stroke-linecap="round"/>';
    });
    var palma = tipo === "abierta" ? [12, 11] : [13, 12];
    var s = negro +
      '<ellipse cx="0" cy="0" rx="' + (palma[0] + 3) + '" ry="' + (palma[1] + 3) + '" fill="' + T + '"/>' +
      piel +
      '<ellipse cx="0" cy="0" rx="' + palma[0] + '" ry="' + palma[1] + '" fill="' + PIEL + '"/>';
    if (tipo !== "abierta") {
      s += '<path d="M-8 -6 C-4 -9 4 -9 9 -5 M-9 0 C-4 -2 4 -2 10 0" stroke="' + T + '" stroke-width="2" fill="none" stroke-linecap="round"/>';
    } else {
      s += '<path d="M-5 4 C-1 7 4 6 7 3" stroke="' + PIEL_SOMBRA + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    }
    // puño de la manga
    s += '<rect x="-13" y="7" width="26" height="9" rx="4" fill="#FFF8E6" stroke="' + T + '" stroke-width="2.8"/>';
    return s;
  }

  function brazo(hombro, codo, palma, tipo, extra) {
    var ang = Math.atan2(palma[1] - codo[1], palma[0] - codo[0]) * 180 / Math.PI + 90;
    if (extra && extra.giro) ang += extra.giro;
    return '<g class="dp-brazo">' + tubo([hombro, codo, palma], 19, CHALECO) +
      '<path d="M' + hombro[0] + " " + hombro[1] + " L" + codo[0] + " " + codo[1] + '" stroke="#5B7DB0" stroke-width="4" stroke-linecap="round" opacity=".55" transform="translate(-3 -3)"/>' +
      '<g class="dp-mano' + (extra && extra.clase ? " " + extra.clase : "") + '" transform="translate(' + palma[0] + " " + palma[1] + ") rotate(" + ang.toFixed(1) + ')">' + mano(tipo) + "</g></g>";
  }

  function librito(x, y, giro) {
    return '<g class="dp-libro" transform="translate(' + x + " " + y + ") rotate(" + giro + ')">' +
      '<rect x="-24" y="-17" width="48" height="34" rx="3" fill="' + T + '" transform="translate(3 3)"/>' +
      '<rect x="-24" y="-17" width="48" height="34" rx="3" fill="#2F6690" stroke="' + T + '" stroke-width="3"/>' +
      '<rect x="-20" y="-13" width="40" height="26" rx="2" fill="none" stroke="#F4C430" stroke-width="1.6"/>' +
      '<text x="0" y="4" text-anchor="middle" font-family="Rotulo, Impact, sans-serif" font-size="11" letter-spacing=".5" fill="#F4C430">REFRANERO</text>' +
      "</g>";
  }

  /* ---------- Cara: ojos, cejas, boca ---------- */
  function ojos(tipo) {
    var s = "";
    // anteojos redondos
    var lentes = '<g class="dp-lentes"><circle cx="97" cy="104" r="19" fill="#DDEFF7" fill-opacity=".35" stroke="' + T + '" stroke-width="3.2"/>' +
      '<circle cx="145" cy="104" r="19" fill="#DDEFF7" fill-opacity=".35" stroke="' + T + '" stroke-width="3.2"/>' +
      '<path d="M116 102 C119 98 123 98 126 102" fill="none" stroke="' + T + '" stroke-width="3"/>' +
      '<path d="M84 95 L90 100 M132 95 L138 100" stroke="#FFF" stroke-width="3" stroke-linecap="round" opacity=".8"/></g>';
    if (tipo === "feliz") {
      s = '<path d="M86 108 C90 98 104 98 108 108" fill="none" stroke="' + T + '" stroke-width="4.2" stroke-linecap="round"/>' +
          '<path d="M134 108 C138 98 152 98 156 108" fill="none" stroke="' + T + '" stroke-width="4.2" stroke-linecap="round"/>';
      return '<g class="dp-ojos">' + s + "</g>" + lentes;
    }
    var rx = 12, ry = 14, rp = 5.6;
    if (tipo === "grande") { rx = 15; ry = 17; rp = 4; }
    if (tipo === "entrecerrado") { ry = 13; }
    s += '<ellipse cx="97" cy="104" rx="' + rx + '" ry="' + ry + '" fill="#FFFDF5" stroke="' + T + '" stroke-width="3"/>';
    s += '<ellipse cx="145" cy="104" rx="' + rx + '" ry="' + ry + '" fill="#FFFDF5" stroke="' + T + '" stroke-width="3"/>';
    s += '<g class="dp-pupilas"><circle cx="99" cy="106" r="' + rp + '" fill="' + T + '"/><circle cx="147" cy="106" r="' + rp + '" fill="' + T + '"/>' +
         '<circle cx="101" cy="103.5" r="1.8" fill="#FFF"/><circle cx="149" cy="103.5" r="1.8" fill="#FFF"/></g>';
    // párpados (parpadeo animado por CSS)
    s += '<g class="dp-parpados"><ellipse cx="97" cy="104" rx="' + (rx + 1.6) + '" ry="' + (ry + 1.6) + '" fill="' + PIEL + '" stroke="' + T + '" stroke-width="3"/>' +
         '<ellipse cx="145" cy="104" rx="' + (rx + 1.6) + '" ry="' + (ry + 1.6) + '" fill="' + PIEL + '" stroke="' + T + '" stroke-width="3"/></g>';
    if (tipo === "entrecerrado") {
      s += '<path d="M84 100 C92 94 104 94 110 99 L110 92 L84 92Z" fill="' + PIEL + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>' +
           '<path d="M132 99 C138 94 150 94 158 100 L158 92 L132 92Z" fill="' + PIEL + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
    }
    return '<g class="dp-ojos">' + s + "</g>" + lentes;
  }

  function cejas(tipo) {
    var c = {
      normal:    ["M78 80 C86 72 100 72 110 79", "M132 79 C142 72 156 72 164 80"],
      alta:      ["M78 72 C86 62 100 62 110 70", "M132 70 C142 62 156 62 164 72"],
      preocupada:["M80 76 C90 77 102 72 110 66", "M132 66 C140 72 152 77 162 76"],
      sabia:     ["M78 82 C86 78 100 78 110 82", "M132 74 C142 64 156 64 164 72"],
      pensativa: ["M78 84 C88 80 100 80 110 84", "M132 70 C142 60 156 62 164 70"]
    }[tipo] || null;
    if (!c) c = ["M78 80 C86 72 100 72 110 79", "M132 79 C142 72 156 72 164 80"];
    return '<g class="dp-cejas">' + c.map(function (d) {
      return '<path d="' + d + '" fill="none" stroke="' + T + '" stroke-width="13" stroke-linecap="round"/>' +
             '<path d="' + d + '" fill="none" stroke="' + CANA + '" stroke-width="8" stroke-linecap="round"/>' +
             '<path d="' + d + '" fill="none" stroke="' + CANA_SOMBRA + '" stroke-width="2" stroke-dasharray="3 4" stroke-linecap="round"/>';
    }).join("") + "</g>";
  }

  function boca(tipo) {
    var m = {
      sonrisa:   '<path d="M104 160 C112 170 130 170 138 160 C132 166 112 166 104 160Z" fill="#7A2A22" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/>',
      abierta:   '<path d="M102 156 C108 182 134 182 140 156 Z" fill="#7A2A22" stroke="' + T + '" stroke-width="3.4" stroke-linejoin="round"/><path d="M110 172 C116 166 126 166 132 172 C126 177 116 177 110 172Z" fill="#E36B5F"/>',
      risa:      '<path d="M98 154 C104 190 138 190 144 154 Z" fill="#7A2A22" stroke="' + T + '" stroke-width="3.4" stroke-linejoin="round"/><path d="M108 176 C116 168 128 168 136 176 C128 184 116 184 108 176Z" fill="#E36B5F"/><path d="M104 156 H138 L136 162 H106Z" fill="#FFF8E6"/>',
      o:         '<ellipse cx="121" cy="166" rx="9" ry="12" fill="#7A2A22" stroke="' + T + '" stroke-width="3.4"/>',
      preocupada:'<path d="M104 166 C110 160 114 168 120 162 C126 168 130 160 138 166" fill="none" stroke="' + T + '" stroke-width="3.6" stroke-linecap="round"/>',
      hmm:       '<path d="M110 164 C118 160 128 162 136 160" fill="none" stroke="' + T + '" stroke-width="3.6" stroke-linecap="round"/>',
      habla:     '<path d="M106 158 C110 174 132 174 136 158 Z" fill="#7A2A22" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/>'
    };
    return '<g class="dp-boca">' + (m[tipo] || m.sonrisa) + "</g>";
  }

  /* ---------- Definición de poses ---------- */
  var HOMBRO_I = [88, 206], HOMBRO_D = [152, 206];
  var POSES = {
    explicando: {
      ojos: "normal", cejas: "normal", boca: "habla", mirada: [0.2, 0.1], cabeza: -3,
      brazos: function () {
        return brazo(HOMBRO_I, [62, 244], [80, 270], "punio") + librito(86, 262, -8) +
               brazo(HOMBRO_D, [186, 228], [206, 200], "abierta", { clase: "dp-gesto" });
      }
    },
    pensando: {
      ojos: "normal", cejas: "pensativa", boca: "hmm", mirada: [0.6, -0.8], cabeza: 7,
      brazos: function () {
        return brazo(HOMBRO_I, [74, 248], [126, 250], "punio", { giro: 40 });
      },
      frente: function () {
        return brazo(HOMBRO_D, [186, 232], [160, 182], "indice", { giro: -30 });
      },
      extras: '<g class="dp-extra dp-interroga"><text x="196" y="58" font-family="Titular, Arial Black" font-size="40" fill="#F4C430" stroke="' + T + '" stroke-width="3" paint-order="stroke">?</text><text x="214" y="36" font-family="Titular, Arial Black" font-size="26" fill="#7FB3D5" stroke="' + T + '" stroke-width="3" paint-order="stroke">?</text></g>'
    },
    celebrando: {
      ojos: "feliz", cejas: "alta", boca: "abierta", mirada: [0, 0], cabeza: 0, animacion: "salto",
      brazos: function () {
        return brazo(HOMBRO_I, [44, 168], [30, 30], "punio") +
               brazo(HOMBRO_D, [196, 168], [212, 30], "punio");
      },
      extras: '<g class="dp-extra dp-destellos">' +
        '<path d="M6 30 L16 36 M4 52 L18 50 M236 30 L226 36 M238 52 L224 50" stroke="' + T + '" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M2 130 L6 140 L16 142 L7 147 L9 158 L2 151 L-6 157 L-3 147 L-11 141 L-1 140Z" fill="#F4C430" stroke="' + T + '" stroke-width="2.5"/>' +
        '<path d="M240 126 L244 136 L254 138 L245 143 L247 154 L240 147 L232 153 L235 143 L227 137 L237 136Z" fill="#F4C430" stroke="' + T + '" stroke-width="2.5"/></g>'
    },
    sorprendido: {
      ojos: "grande", cejas: "alta", boca: "o", mirada: [0, 0], cabeza: 0, sombrero: "salta", animacion: "susto",
      brazos: function () {
        return brazo(HOMBRO_I, [52, 214], [26, 188], "abierta", { giro: -15 }) +
               brazo(HOMBRO_D, [188, 214], [214, 188], "abierta", { giro: 15 });
      },
      extras: '<g class="dp-extra dp-exclama"><text x="200" y="40" font-family="Titular, Arial Black" font-size="46" fill="#C8312B" stroke="' + T + '" stroke-width="3" paint-order="stroke">!</text>' +
        '<path d="M34 30 L42 46 M20 50 L36 56 M206 64 L226 58" stroke="' + T + '" stroke-width="4" stroke-linecap="round"/></g>'
    },
    preocupado: {
      ojos: "normal", cejas: "preocupada", boca: "preocupada", mirada: [-0.4, 0.3], cabeza: -5, animacion: "tiembla",
      brazos: function () {
        return brazo(HOMBRO_I, [82, 250], [112, 232], "abierta", { giro: 30, clase: "dp-retuerce" }) +
               brazo(HOMBRO_D, [158, 250], [130, 232], "abierta", { giro: -30, clase: "dp-retuerce" });
      },
      extras: '<g class="dp-extra"><path class="dp-gota" d="M176 74 C170 86 168 92 172 97 C176 101 183 99 184 93 C185 87 180 80 176 74Z" fill="#7FB3D5" stroke="' + T + '" stroke-width="2.8"/>' +
        '<path d="M60 64 C56 70 56 74 60 78" stroke="' + T + '" stroke-width="3" fill="none" stroke-linecap="round"/></g>'
    },
    riendose: {
      ojos: "feliz", cejas: "alta", boca: "risa", mirada: [0, 0], cabeza: -8, animacion: "carcajada",
      brazos: function () {
        return brazo(HOMBRO_I, [66, 246], [96, 262], "abierta", { giro: 70 }) +
               brazo(HOMBRO_D, [174, 246], [144, 262], "abierta", { giro: -70 });
      },
      extras: '<g class="dp-extra dp-jaja"><text x="178" y="50" font-family="Titular, Arial Black" font-size="24" fill="#F4C430" stroke="' + T + '" stroke-width="3" paint-order="stroke" transform="rotate(12 190 44)">¡JA!</text>' +
        '<text x="4" y="66" font-family="Titular, Arial Black" font-size="22" fill="#F4C430" stroke="' + T + '" stroke-width="3" paint-order="stroke" transform="rotate(-14 30 60)">¡JA!</text>' +
        '<path d="M76 112 C72 118 72 122 76 124 M166 112 C170 118 170 122 166 124" stroke="#7FB3D5" stroke-width="4" fill="none" stroke-linecap="round"/></g>'
    },
    senalando: {
      ojos: "normal", cejas: "normal", boca: "habla", mirada: [0.9, 0], cabeza: 4,
      brazos: function () {
        return brazo(HOMBRO_I, [58, 236], [78, 262], "punio") +
               brazo(HOMBRO_D, [196, 206], [232, 196], "indice", { clase: "dp-apunta" });
      },
      extras: '<g class="dp-extra"><path d="M262 178 L272 172 M264 196 L276 196 M262 214 L272 220" stroke="' + T + '" stroke-width="3.5" stroke-linecap="round"/></g>'
    },
    aconsejando: {
      ojos: "entrecerrado", cejas: "sabia", boca: "sonrisa", mirada: [0.3, -0.2], cabeza: -4,
      brazos: function () {
        return brazo(HOMBRO_I, [64, 248], [92, 264], "punio") + librito(96, 258, 6) +
               brazo(HOMBRO_D, [190, 196], [190, 146], "indice", { clase: "dp-dedo" });
      },
      extras: '<g class="dp-extra"><path d="M206 118 C214 112 218 104 216 96" stroke="' + T + '" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M174 116 C166 110 164 102 166 94" stroke="' + T + '" stroke-width="3" fill="none" stroke-linecap="round"/></g>'
    },
    saludando: {
      ojos: "normal", cejas: "alta", boca: "abierta", mirada: [0, 0.1], cabeza: 5,
      brazos: function () {
        return brazo(HOMBRO_I, [62, 244], [80, 270], "punio") + librito(86, 262, -8) +
               brazo(HOMBRO_D, [206, 184], [234, 136], "abierta", { clase: "dp-saludo", giro: 12 });
      },
      extras: '<g class="dp-extra"><path d="M256 112 C264 120 264 132 256 140 M264 104 C276 118 276 136 264 148" stroke="' + T + '" stroke-width="3" fill="none" stroke-linecap="round"/></g>'
    }
  };

  /* ---------- Cuerpo fijo ---------- */
  function cuerpoBase() {
    // Piernas cortas y botas
    var piernas = '<g class="dp-piernas">' +
      tubo([[104, 290], [100, 318]], 22, PANTALON) + tubo([[138, 290], [142, 318]], 22, PANTALON) +
      '<path d="M78 330 C78 316 92 312 104 314 L112 316 L112 332 Z" fill="#5A341C" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M164 330 C164 316 150 312 138 314 L130 316 L130 332 Z" fill="#5A341C" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M76 331 H114 M128 331 H166" stroke="' + T + '" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M86 320 C90 317 96 316 100 317" stroke="#8C5A34" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>';

    // Manta (chamanto) con franjas, que se balancea
    var manta = '<g class="dp-manta">' +
      '<path d="M120 182 C96 182 78 192 70 212 C62 236 58 264 56 292 C80 300 100 298 120 302 C140 298 160 300 184 292 C182 264 178 236 170 212 C162 192 144 182 120 182Z" fill="' + MANTA + '" stroke="' + T + '" stroke-width="3.6" stroke-linejoin="round"/>' +
      '<path d="M58 278 C80 286 100 284 120 288 C140 284 160 286 182 278 L183 288 C160 296 140 294 120 298 C100 294 80 296 57 288Z" fill="#F4C430" stroke="' + T + '" stroke-width="2.2"/>' +
      '<path d="M60 262 C80 270 100 268 120 272 C140 268 160 270 180 262 L181 270 C160 278 140 276 120 280 C100 276 80 278 59 270Z" fill="#2F6690" stroke="' + T + '" stroke-width="2.2"/>' +
      '<path d="M62 250 C80 256 100 255 120 258 C140 255 160 256 178 250" fill="none" stroke="#4F8A3C" stroke-width="4"/>' +
      '<path d="M62 268 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6" fill="none" stroke="#FFF8E6" stroke-width="1.6" opacity=".9"/>' +
      '<path d="M120 182 C150 186 168 204 176 240 C180 262 182 280 184 292 C170 296 160 297 150 298 C156 260 150 220 130 190Z" fill="url(#pt-tinta)" opacity=".22"/>' +
      '<path d="M84 208 C78 224 74 244 72 262" stroke="#E07A4F" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>' +
      // flecos
      '<path d="M60 292 v8 M68 294 v8 M76 296 v8 M84 297 v8 M92 298 v8 M100 299 v8 M108 300 v8 M116 301 v8 M124 301 v8 M132 300 v8 M140 299 v8 M148 298 v8 M156 297 v8 M164 296 v8 M172 294 v8 M180 292 v8" stroke="' + T + '" stroke-width="2.4" stroke-linecap="round"/>' +
      // cuello de la camisa
      '<path d="M100 184 L120 200 L140 184 L134 178 L106 178Z" fill="#FFF8E6" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M120 200 L120 214" stroke="' + T + '" stroke-width="2.5"/>' +
      "</g>";
    return piernas + manta;
  }

  function cabezaBase() {
    return '' +
      // orejas
      '<g class="dp-orejas"><ellipse cx="58" cy="118" rx="14" ry="19" fill="' + PIEL + '" stroke="' + T + '" stroke-width="3.2"/><path d="M58 108 C52 114 54 124 60 128" stroke="' + PIEL_SOMBRA + '" stroke-width="3" fill="none"/>' +
      '<ellipse cx="184" cy="118" rx="14" ry="19" fill="' + PIEL + '" stroke="' + T + '" stroke-width="3.2"/><path d="M184 108 C190 114 188 124 182 128" stroke="' + PIEL_SOMBRA + '" stroke-width="3" fill="none"/></g>' +
      // cabeza grande y redonda
      '<path d="M121 56 C164 56 186 84 186 118 C186 156 160 186 121 186 C82 186 56 156 56 118 C56 84 78 56 121 56Z" fill="' + PIEL + '" stroke="' + T + '" stroke-width="3.6"/>' +
      '<path d="M160 70 C182 88 186 124 172 152 C166 164 156 174 142 180 C162 164 172 136 168 108 C166 92 164 80 160 70Z" fill="' + PIEL_SOMBRA + '" opacity=".75"/>' +
      '<path d="M160 70 C182 88 186 124 172 152 C166 164 156 174 142 180 C162 164 172 136 168 108 C166 92 164 80 160 70Z" fill="url(#pt-fino)" opacity=".18"/>' +
      // patillas canosas
      '<path d="M62 96 C58 112 62 128 70 138 C68 124 70 110 74 98Z" fill="' + CANA + '" stroke="' + T + '" stroke-width="2.6"/>' +
      '<path d="M180 96 C184 112 180 128 172 138 C174 124 172 110 168 98Z" fill="' + CANA + '" stroke="' + T + '" stroke-width="2.6"/>' +
      // mejillas
      '<ellipse cx="80" cy="140" rx="13" ry="9" fill="#E9735F" opacity=".45"/><ellipse cx="162" cy="140" rx="13" ry="9" fill="#E9735F" opacity=".45"/>' +
      // arrugas de sabio
      '<path d="M100 64 C110 60 132 60 142 64 M104 70 C114 67 128 67 138 70" stroke="' + PIEL_SOMBRA + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
  }

  function narizYBigote() {
    return '<g class="dp-nariz"><path d="M121 104 C104 106 98 126 106 136 C112 144 132 144 138 136 C146 126 138 106 121 104Z" fill="' + NARIZ + '" stroke="' + T + '" stroke-width="3.4"/>' +
      '<ellipse cx="114" cy="116" rx="5" ry="7" fill="#FFF" opacity=".7"/>' +
      '<path d="M110 136 C114 132 118 134 118 136 M124 136 C124 134 128 132 132 136" stroke="' + T + '" stroke-width="2.2" fill="none"/></g>' +
      '<g class="dp-bigote">' +
      '<path d="M121 138 C112 132 96 132 86 140 C76 146 70 156 62 152 C64 164 80 168 94 162 C106 158 114 152 121 150 C128 152 136 158 148 162 C162 168 178 164 180 152 C172 156 166 146 156 140 C146 132 130 132 121 138Z" fill="' + CANA + '" stroke="' + T + '" stroke-width="3.4" stroke-linejoin="round"/>' +
      '<path d="M96 144 C102 148 108 150 114 148 M90 152 C98 156 106 156 112 154 M128 148 C134 150 140 148 146 144 M130 154 C136 156 144 156 152 152" stroke="' + CANA_SOMBRA + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M62 152 C58 148 58 142 62 140 M180 152 C184 148 184 142 180 140" stroke="' + T + '" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      "</g>";
  }

  function chupalla() {
    return '<g class="dp-sombrero">' +
      // ala ancha
      '<ellipse cx="121" cy="70" rx="104" ry="20" fill="' + T + '" transform="translate(3 4)"/>' +
      '<ellipse cx="121" cy="70" rx="104" ry="20" fill="url(#paja)" stroke="' + T + '" stroke-width="3.6"/>' +
      '<ellipse cx="121" cy="70" rx="86" ry="13" fill="none" stroke="#B8862B" stroke-width="1.8" stroke-dasharray="5 4"/>' +
      '<path d="M30 76 C70 90 172 90 212 76" stroke="#B8862B" stroke-width="3" fill="none" opacity=".7"/>' +
      // copa plana
      '<path d="M70 70 C70 54 72 32 78 24 C96 16 146 16 164 24 C170 32 172 54 172 70 C150 78 92 78 70 70Z" fill="url(#paja)" stroke="' + T + '" stroke-width="3.6" stroke-linejoin="round"/>' +
      '<path d="M78 24 C96 30 146 30 164 24" stroke="' + T + '" stroke-width="2.6" fill="none"/>' +
      '<path d="M150 24 C162 36 166 54 166 70 C160 72 154 74 148 74 C152 56 152 40 150 24Z" fill="url(#pt-tinta)" opacity=".2"/>' +
      // cinta tricolor
      '<path d="M71 56 C92 62 150 62 171 56 L172 68 C150 76 92 76 70 68Z" fill="#C8312B" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M71 60 C92 66 150 66 171 60" stroke="#FFF8E6" stroke-width="2.2" fill="none"/>' +
      '<path d="M71 64 C92 70 150 70 171 64" stroke="#2F6690" stroke-width="2.2" fill="none"/>' +
      '<path d="M88 30 C86 40 86 50 87 56" stroke="#FFF3B0" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>' +
      "</g>";
  }

  /* ---------- Ensamblaje ---------- */
  var contador = 0;

  function construirSVG(nombrePose) {
    var p = POSES[nombrePose] || POSES.explicando;
    return '<svg class="don-peiro dp-pose-' + nombrePose + (p.animacion ? " dp-anim-" + p.animacion : "") + (p.sombrero ? " dp-sombrero-" + p.sombrero : "") +
      '" viewBox="-20 -10 300 350" role="img" aria-label="Don Peiro, ' + nombrePose + '">' +
      '<ellipse class="dp-sombra-suelo" cx="121" cy="334" rx="70" ry="8" fill="' + T + '" opacity=".25"/>' +
      '<g class="dp-todo" filter="url(#trazo1)">' +
        '<g class="dp-cuerpo">' + cuerpoBase() +
          '<g class="dp-brazos">' + p.brazos() + "</g>" +
          '<g class="dp-cabeza" style="--inclina:' + (p.cabeza || 0) + 'deg">' + cabezaBase() +
            ojos(p.ojos) + cejas(p.cejas) + narizYBigote() + boca(p.boca) + chupalla() +
          "</g>" +
          (p.frente ? '<g class="dp-brazos-frente">' + p.frente() + "</g>" : "") +
        "</g>" +
        (p.extras || "") +
      "</g></svg>";
  }

  function crear(contenedor, op) {
    op = op || {};
    var id = ++contador;
    var envoltorio = DDH.el("div", { class: "dp-marco" + (op.clase ? " " + op.clase : "") });
    if (op.tamano) envoltorio.style.width = op.tamano;
    contenedor.appendChild(envoltorio);

    var estado = { pose: op.pose || "explicando", hablando: false, vivo: true, mirada: null };
    var tMirada = 0, tHervor = 0;

    function pintar() {
      envoltorio.innerHTML = construirSVG(estado.pose);
      var svg = envoltorio.firstChild;
      if (estado.hablando) svg.classList.add("dp-hablando");
      var m = POSES[estado.pose].mirada || [0, 0];
      aplicarMirada(estado.mirada || m);
    }

    function aplicarMirada(v) {
      var g = envoltorio.querySelector(".dp-pupilas");
      if (!g) return;
      var x = Math.max(-1, Math.min(1, v[0])) * 5.5;
      var y = Math.max(-1, Math.min(1, v[1])) * 5;
      g.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
    }

    // Ojos que miran alrededor de forma natural
    function sigueVivo() {
      if (estado.vivo && !envoltorio.isConnected && estado.montado) estado.vivo = false;
      if (envoltorio.isConnected) estado.montado = true;
      return estado.vivo;
    }
    function vagarMirada() {
      if (!sigueVivo()) return;
      if (!estado.mirada && !DDH.movimientoReducido()) {
        var base = POSES[estado.pose].mirada || [0, 0];
        var r = Math.random();
        var v = r < 0.45 ? base : [base[0] + (Math.random() - 0.5) * 1.4, base[1] + (Math.random() - 0.5) * 1];
        aplicarMirada(v);
      }
      tMirada = setTimeout(vagarMirada, 1200 + Math.random() * 2200);
    }

    // "Hervor" del trazo: la línea cambia levemente como animación dibujada a mano
    var filtros = ["trazo1", "trazo2", "trazo3"], fi = 0;
    function hervir() {
      if (!sigueVivo()) return;
      if (!DDH.movimientoReducido() && document.visibilityState !== "hidden" && !document.documentElement.classList.contains("liviano")) {
        var g = envoltorio.querySelector(".dp-todo");
        fi = (fi + 1) % 3;
        if (g) g.setAttribute("filter", "url(#" + filtros[fi] + ")");
      }
      tHervor = setTimeout(hervir, 160);
    }

    pintar();
    vagarMirada();
    if (op.hervor !== false) hervir();

    return {
      id: id,
      elemento: envoltorio,
      pose: function (nombre) {
        if (!POSES[nombre]) nombre = "explicando";
        if (nombre === estado.pose) {
          // re-disparar la animación de la pose
          envoltorio.classList.remove("dp-cambio"); void envoltorio.offsetWidth; envoltorio.classList.add("dp-cambio");
          return;
        }
        estado.pose = nombre;
        estado.mirada = null;
        envoltorio.classList.remove("dp-cambio"); void envoltorio.offsetWidth;
        pintar();
        envoltorio.classList.add("dp-cambio");
      },
      poseActual: function () { return estado.pose; },
      hablar: function (si) {
        estado.hablando = !!si;
        var s = envoltorio.querySelector("svg");
        if (s) s.classList.toggle("dp-hablando", estado.hablando);
      },
      mirar: function (x, y) {
        estado.mirada = x === null ? null : [x, y];
        aplicarMirada(estado.mirada || POSES[estado.pose].mirada || [0, 0]);
      },
      destruir: function () {
        estado.vivo = false;
        clearTimeout(tMirada); clearTimeout(tHervor);
        envoltorio.remove();
      }
    };
  }

  DDH.DonPeiro = {
    crear: crear,
    svg: construirSVG,
    poses: Object.keys(POSES),
    nombresPoses: {
      explicando: "Explicando instrucciones",
      pensando: "Pensando",
      celebrando: "Celebrando",
      sorprendido: "Sorprendido",
      preocupado: "Preocupado",
      riendose: "Riéndose",
      senalando: "Señalando",
      aconsejando: "Entregando consejos",
      saludando: "Saludando"
    }
  };
})();
;

/* ===== js/arte/personajes.js ===== */
/* =========================================================
   Del dicho al hecho · arte/personajes.js
   Generador de personajes secundarios combinables:
   cuerpo, piel, peinado, sombrero, ropa, accesorio, expresión
   y pose de brazos. Incluye un elenco fijo con nombres.

     DDH.Personajes.svg(rasgos)          -> cadena SVG
     DDH.Personajes.elenco               -> presets con nombre
     DDH.Personajes.aleatorio(azar, op)  -> rasgos al azar
     DDH.Personajes.variar(preset, azar) -> preset con variaciones
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var T = "#1E140D";

  var PIELES = ["#F6D2B4", "#F2C29B", "#E3A97F", "#C98B62", "#A86E4A"];
  var PELOS = ["#2B1B12", "#5A3720", "#8C5A2B", "#C98B3B", "#D9D4CB", "#9B9690", "#7A2E1C"];
  var ROPA = ["#C2552D", "#2F6690", "#4F8A3C", "#D99A2B", "#C8312B", "#7A4E9C", "#E07A4F", "#3E7C8C", "#F4C430", "#8C5A34"];
  var PANTALON = ["#2F4F7F", "#4A3A2A", "#5C5C66", "#3E5E3A", "#1F3F66"];

  function tubo(puntos, ancho, color) {
    var d = "M" + puntos.map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" L");
    return '<path d="' + d + '" fill="none" stroke="' + T + '" stroke-width="' + (ancho + 6) + '" stroke-linecap="round" stroke-linejoin="round"/>' +
           '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + ancho + '" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function manito(x, y, piel, abierta) {
    if (abierta) {
      return '<g transform="translate(' + x.toFixed(1) + " " + y.toFixed(1) + ')">' +
        '<path d="M-5 -2 L-8 -12 M-1 -4 L-1 -15 M3 -4 L5 -14 M6 -1 L10 -9" stroke="' + T + '" stroke-width="7" stroke-linecap="round"/>' +
        '<circle r="8.5" fill="' + T + '"/>' +
        '<path d="M-5 -2 L-8 -12 M-1 -4 L-1 -15 M3 -4 L5 -14 M6 -1 L10 -9" stroke="' + piel + '" stroke-width="3.6" stroke-linecap="round"/>' +
        '<circle r="6.5" fill="' + piel + '"/></g>';
    }
    return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="8" fill="' + piel + '" stroke="' + T + '" stroke-width="3"/>' +
      '<path d="M' + (x - 4).toFixed(1) + " " + (y - 2).toFixed(1) + " q4 -3 8 0" + '" stroke="' + T + '" stroke-width="1.6" fill="none"/>';
  }

  /* ---------- Rostro ---------- */
  function cara(r, cx, cy) {
    var e = r.expresion || "feliz";
    var ox = 15, oy = cy - 2;
    var s = "";
    // ojos
    if (e === "picaro") {
      s += '<path d="M' + (cx - ox - 7) + " " + oy + " q7 -6 14 0" + '" stroke="' + T + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>';
      s += '<ellipse cx="' + (cx + ox) + '" cy="' + oy + '" rx="7" ry="8.5" fill="#FFFDF5" stroke="' + T + '" stroke-width="2.6"/><circle cx="' + (cx + ox + 1.5) + '" cy="' + (oy + 1) + '" r="3.6" fill="' + T + '"/>';
    } else {
      var ry = e === "sorprendido" ? 10 : 8.5, rp = e === "sorprendido" ? 2.8 : 3.8;
      [cx - ox, cx + ox].forEach(function (x) {
        s += '<ellipse cx="' + x + '" cy="' + oy + '" rx="7.5" ry="' + ry + '" fill="#FFFDF5" stroke="' + T + '" stroke-width="2.6"/>' +
             '<circle cx="' + (x + 1.2) + '" cy="' + (oy + 1) + '" r="' + rp + '" fill="' + T + '"/><circle cx="' + (x + 2.4) + '" cy="' + (oy - 1) + '" r="1.2" fill="#FFF"/>';
      });
      s += '<g class="ps-parpados"><ellipse cx="' + (cx - ox) + '" cy="' + oy + '" rx="9" ry="' + (ry + 1.4) + '" fill="' + r.piel + '" stroke="' + T + '" stroke-width="2.6"/>' +
           '<ellipse cx="' + (cx + ox) + '" cy="' + oy + '" rx="9" ry="' + (ry + 1.4) + '" fill="' + r.piel + '" stroke="' + T + '" stroke-width="2.6"/></g>';
    }
    if (r.lentes) {
      s += '<g fill="#DDEFF7" fill-opacity=".3" stroke="' + T + '" stroke-width="2.6"><rect x="' + (cx - ox - 11) + '" y="' + (oy - 10) + '" width="22" height="19" rx="7"/><rect x="' + (cx + ox - 11) + '" y="' + (oy - 10) + '" width="22" height="19" rx="7"/></g>' +
           '<path d="M' + (cx - 4) + " " + (oy - 2) + " h8" + '" stroke="' + T + '" stroke-width="2.6"/>';
    }
    // cejas
    var cj = {
      feliz: [[-22, -16, -8, -18], [8, -18, 22, -16]],
      neutro: [[-22, -15, -8, -15], [8, -15, 22, -15]],
      enojado: [[-22, -20, -7, -13], [7, -13, 22, -20]],
      preocupado: [[-22, -13, -7, -20], [7, -20, 22, -13]],
      sorprendido: [[-22, -22, -8, -25], [8, -25, 22, -22]],
      picaro: [[-22, -14, -8, -14], [8, -22, 22, -18]]
    }[e] || [[-22, -16, -8, -18], [8, -18, 22, -16]];
    var colCeja = r.pelo === "pelado" ? "#9B9690" : r.colorPelo;
    cj.forEach(function (c) {
      s += '<path d="M' + (cx + c[0]) + " " + (oy + c[1]) + " L" + (cx + c[2]) + " " + (oy + c[3]) + '" stroke="' + T + '" stroke-width="6" stroke-linecap="round"/>' +
           '<path d="M' + (cx + c[0]) + " " + (oy + c[1]) + " L" + (cx + c[2]) + " " + (oy + c[3]) + '" stroke="' + colCeja + '" stroke-width="3" stroke-linecap="round"/>';
    });
    // nariz
    var nz = r.nariz || "redonda";
    if (nz === "larga") s += '<path d="M' + cx + " " + (oy + 2) + " C" + (cx + 14) + " " + (oy + 14) + " " + (cx + 10) + " " + (oy + 20) + " " + (cx - 1) + " " + (oy + 18) + '" fill="' + r.piel + '" stroke="' + T + '" stroke-width="2.8" stroke-linejoin="round"/>';
    else if (nz === "papa") s += '<ellipse cx="' + cx + '" cy="' + (oy + 14) + '" rx="9" ry="7.5" fill="#E58B70" stroke="' + T + '" stroke-width="2.8"/>';
    else s += '<ellipse cx="' + cx + '" cy="' + (oy + 13) + '" rx="5.5" ry="5" fill="' + r.piel + '" stroke="' + T + '" stroke-width="2.6"/><circle cx="' + (cx - 1.6) + '" cy="' + (oy + 11.5) + '" r="1.5" fill="#FFF" opacity=".7"/>';
    // mejillas
    s += '<ellipse cx="' + (cx - 22) + '" cy="' + (oy + 15) + '" rx="7" ry="4.5" fill="#E9735F" opacity=".4"/><ellipse cx="' + (cx + 22) + '" cy="' + (oy + 15) + '" rx="7" ry="4.5" fill="#E9735F" opacity=".4"/>';
    // bigote / barba
    if (r.vello === "bigote") {
      s += '<path d="M' + (cx - 16) + " " + (oy + 24) + " C" + (cx - 10) + " " + (oy + 16) + " " + (cx + 10) + " " + (oy + 16) + " " + (cx + 16) + " " + (oy + 24) + " C" + (cx + 8) + " " + (oy + 21) + " " + (cx - 8) + " " + (oy + 21) + " " + (cx - 16) + " " + (oy + 24) + ' Z" fill="' + r.colorPelo + '" stroke="' + T + '" stroke-width="2.6" stroke-linejoin="round"/>';
    }
    // boca
    var by = oy + 27;
    var bocas = {
      feliz: '<path d="M' + (cx - 10) + " " + by + " Q" + cx + " " + (by + 12) + " " + (cx + 10) + " " + by + ' Z" fill="#7A2A22" stroke="' + T + '" stroke-width="2.6" stroke-linejoin="round"/>',
      neutro: '<path d="M' + (cx - 7) + " " + (by + 3) + " H" + (cx + 7) + '" stroke="' + T + '" stroke-width="3" stroke-linecap="round"/>',
      enojado: '<path d="M' + (cx - 9) + " " + (by + 6) + " Q" + cx + " " + (by - 2) + " " + (cx + 9) + " " + (by + 6) + '" stroke="' + T + '" stroke-width="3" fill="none" stroke-linecap="round"/>',
      preocupado: '<path d="M' + (cx - 9) + " " + (by + 4) + " q4 -4 9 0 t9 0" + '" stroke="' + T + '" stroke-width="3" fill="none" stroke-linecap="round"/>',
      sorprendido: '<ellipse cx="' + cx + '" cy="' + (by + 4) + '" rx="5.5" ry="7" fill="#7A2A22" stroke="' + T + '" stroke-width="2.6"/>',
      picaro: '<path d="M' + (cx - 8) + " " + (by + 2) + " Q" + (cx + 2) + " " + (by + 8) + " " + (cx + 11) + " " + (by - 2) + '" stroke="' + T + '" stroke-width="3" fill="none" stroke-linecap="round"/>'
    };
    s += bocas[e] || bocas.feliz;
    if (r.vello === "barba") {
      s += '<path d="M' + (cx - 30) + " " + (oy + 8) + " C" + (cx - 30) + " " + (oy + 46) + " " + (cx + 30) + " " + (oy + 46) + " " + (cx + 30) + " " + (oy + 8) +
           " C" + (cx + 22) + " " + (oy + 22) + " " + (cx + 12) + " " + (oy + 22) + " " + cx + " " + (oy + 20) + " C" + (cx - 12) + " " + (oy + 22) + " " + (cx - 22) + " " + (oy + 22) + " " + (cx - 30) + " " + (oy + 8) + 'Z" fill="' + r.colorPelo + '" stroke="' + T + '" stroke-width="2.8" stroke-linejoin="round"/>' +
           '<ellipse cx="' + cx + '" cy="' + (by + 3) + '" rx="7" ry="4" fill="#7A2A22" stroke="' + T + '" stroke-width="2.4"/>';
    }
    return s;
  }

  /* ---------- Pelo y sombreros ---------- */
  function peloAtras(r, cx, cy) {
    var c = r.colorPelo, s = "";
    if (r.pelo === "largo") s = '<path d="M' + (cx - 40) + " " + (cy - 6) + " C" + (cx - 48) + " " + (cy + 30) + " " + (cx - 46) + " " + (cy + 54) + " " + (cx - 34) + " " + (cy + 60) + " L" + (cx + 34) + " " + (cy + 60) + " C" + (cx + 46) + " " + (cy + 54) + " " + (cx + 48) + " " + (cy + 30) + " " + (cx + 40) + " " + (cy - 6) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3"/>';
    if (r.pelo === "trenzas") {
      [-1, 1].forEach(function (k) {
        var x = cx + k * 36;
        s += '<path d="M' + x + " " + (cy + 6) + " C" + (x + k * 10) + " " + (cy + 30) + " " + (x + k * 4) + " " + (cy + 56) + " " + (x + k * 10) + " " + (cy + 70) + '" stroke="' + T + '" stroke-width="15" stroke-linecap="round" fill="none"/>' +
             '<path d="M' + x + " " + (cy + 6) + " C" + (x + k * 10) + " " + (cy + 30) + " " + (x + k * 4) + " " + (cy + 56) + " " + (x + k * 10) + " " + (cy + 70) + '" stroke="' + c + '" stroke-width="9" stroke-linecap="round" fill="none" stroke-dasharray="7 2"/>' +
             '<circle cx="' + (x + k * 10) + '" cy="' + (cy + 72) + '" r="5" fill="#C8312B" stroke="' + T + '" stroke-width="2.4"/>';
      });
    }
    if (r.pelo === "mono") s = '<circle cx="' + cx + '" cy="' + (cy - 42) + '" r="15" fill="' + c + '" stroke="' + T + '" stroke-width="3"/><path d="M' + (cx - 8) + " " + (cy - 46) + " q8 -6 16 0" + '" stroke="' + T + '" stroke-width="1.8" fill="none"/>';
    if (r.pelo === "crespo") {
      for (var i = 0; i < 9; i++) {
        var a = Math.PI * (1.05 + i * 0.11);
        s += '<circle cx="' + (cx + Math.cos(a) * 40).toFixed(1) + '" cy="' + (cy - 6 + Math.sin(a) * 40).toFixed(1) + '" r="14" fill="' + c + '" stroke="' + T + '" stroke-width="3"/>';
      }
    }
    return s;
  }
  function peloFrente(r, cx, cy) {
    var c = r.colorPelo;
    switch (r.pelo) {
      case "corto": return '<path d="M' + (cx - 37) + " " + (cy - 4) + " C" + (cx - 40) + " " + (cy - 44) + " " + (cx + 40) + " " + (cy - 48) + " " + (cx + 37) + " " + (cy - 4) + " C" + (cx + 30) + " " + (cy - 22) + " " + (cx + 10) + " " + (cy - 26) + " " + (cx - 4) + " " + (cy - 18) + " C" + (cx - 16) + " " + (cy - 26) + " " + (cx - 32) + " " + (cy - 18) + " " + (cx - 37) + " " + (cy - 4) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
      case "chasquilla": return '<path d="M' + (cx - 38) + " " + (cy) + " C" + (cx - 42) + " " + (cy - 46) + " " + (cx + 42) + " " + (cy - 46) + " " + (cx + 38) + " " + cy + " L" + (cx + 30) + " " + (cy - 14) + " L" + (cx + 20) + " " + (cy - 6) + " L" + (cx + 10) + " " + (cy - 16) + " L" + cx + " " + (cy - 8) + " L" + (cx - 12) + " " + (cy - 18) + " L" + (cx - 22) + " " + (cy - 8) + " L" + (cx - 30) + " " + (cy - 16) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
      case "pelado": return '<path d="M' + (cx - 37) + " " + (cy + 4) + " C" + (cx - 40) + " " + (cy - 10) + " " + (cx - 34) + " " + (cy - 18) + " " + (cx - 28) + " " + (cy - 18) + " L" + (cx - 30) + " " + (cy + 6) + 'Z M' + (cx + 37) + " " + (cy + 4) + " C" + (cx + 40) + " " + (cy - 10) + " " + (cx + 34) + " " + (cy - 18) + " " + (cx + 28) + " " + (cy - 18) + " L" + (cx + 30) + " " + (cy + 6) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="2.6"/><path d="M' + (cx - 14) + " " + (cy - 30) + " q8 -6 16 -4" + '" stroke="#FFF" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round"/>';
      case "crespo": return '<path d="M' + (cx - 36) + " " + (cy - 8) + " q6 -10 12 -2 q4 -10 12 -4 q6 -10 12 -2 q6 -10 12 -2 q6 -8 12 2 q6 -6 10 4" + '" fill="' + c + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
      default: // largo, trenzas, moño: partidura al medio
        return '<path d="M' + (cx - 38) + " " + (cy + 4) + " C" + (cx - 44) + " " + (cy - 46) + " " + (cx + 44) + " " + (cy - 46) + " " + (cx + 38) + " " + (cy + 4) + " C" + (cx + 32) + " " + (cy - 20) + " " + (cx + 12) + " " + (cy - 28) + " " + cx + " " + (cy - 30) + " C" + (cx - 12) + " " + (cy - 28) + " " + (cx - 32) + " " + (cy - 20) + " " + (cx - 38) + " " + (cy + 4) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
    }
  }
  function sombrero(r, cx, cy) {
    var c = r.colorSombrero || "#C8312B";
    switch (r.sombrero) {
      case "jockey": return '<path d="M' + (cx - 38) + " " + (cy - 14) + " C" + (cx - 38) + " " + (cy - 52) + " " + (cx + 38) + " " + (cy - 52) + " " + (cx + 38) + " " + (cy - 14) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/>' +
        '<path d="M' + (cx + 20) + " " + (cy - 18) + " C" + (cx + 44) + " " + (cy - 24) + " " + (cx + 60) + " " + (cy - 18) + " " + (cx + 62) + " " + (cy - 10) + " C" + (cx + 50) + " " + (cy - 8) + " " + (cx + 30) + " " + (cy - 10) + " " + (cx + 14) + " " + (cy - 12) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<circle cx="' + cx + '" cy="' + (cy - 44) + '" r="3.5" fill="' + T + '"/><path d="M' + (cx - 26) + " " + (cy - 34) + " q10 -10 22 -10" + '" stroke="#FFF" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/>';
      case "gorro": return '<path d="M' + (cx - 38) + " " + (cy - 10) + " C" + (cx - 40) + " " + (cy - 56) + " " + (cx + 40) + " " + (cy - 56) + " " + (cx + 38) + " " + (cy - 10) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3.2"/>' +
        '<rect x="' + (cx - 40) + '" y="' + (cy - 20) + '" width="80" height="14" rx="6" fill="#FFF8E6" stroke="' + T + '" stroke-width="3"/>' +
        '<path d="M' + (cx - 34) + " " + (cy - 13) + " h68" + '" stroke="' + c + '" stroke-width="3" stroke-dasharray="4 4"/>' +
        '<circle cx="' + cx + '" cy="' + (cy - 54) + '" r="9" fill="#FFF8E6" stroke="' + T + '" stroke-width="3"/>';
      case "panuelo": return '<path d="M' + (cx - 40) + " " + (cy - 2) + " C" + (cx - 44) + " " + (cy - 54) + " " + (cx + 44) + " " + (cy - 54) + " " + (cx + 40) + " " + (cy - 2) + " C" + (cx + 28) + " " + (cy - 20) + " " + (cx - 28) + " " + (cy - 20) + " " + (cx - 40) + " " + (cy - 2) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/>' +
        '<g fill="#FFF8E6"><circle cx="' + (cx - 18) + '" cy="' + (cy - 30) + '" r="3"/><circle cx="' + (cx + 4) + '" cy="' + (cy - 38) + '" r="3"/><circle cx="' + (cx + 22) + '" cy="' + (cy - 26) + '" r="3"/><circle cx="' + (cx - 4) + '" cy="' + (cy - 24) + '" r="2.4"/></g>' +
        '<path d="M' + (cx + 38) + " " + (cy - 6) + " l14 6 l-6 10 Z" + '" fill="' + c + '" stroke="' + T + '" stroke-width="2.6" stroke-linejoin="round"/>';
      case "boina": return '<ellipse cx="' + (cx - 2) + '" cy="' + (cy - 30) + '" rx="44" ry="16" fill="' + c + '" stroke="' + T + '" stroke-width="3.2"/><path d="M' + (cx - 2) + " " + (cy - 46) + " v-6" + '" stroke="' + T + '" stroke-width="4" stroke-linecap="round"/><path d="M' + (cx - 30) + " " + (cy - 34) + " q14 -8 30 -8" + '" stroke="#FFF" stroke-width="2.5" fill="none" opacity=".35"/>';
      case "casco": return '<path d="M' + (cx - 40) + " " + (cy - 14) + " C" + (cx - 40) + " " + (cy - 58) + " " + (cx + 40) + " " + (cy - 58) + " " + (cx + 40) + " " + (cy - 14) + 'Z" fill="#F4C430" stroke="' + T + '" stroke-width="3.2"/><rect x="' + (cx - 48) + '" y="' + (cy - 18) + '" width="96" height="9" rx="4" fill="#F4C430" stroke="' + T + '" stroke-width="3"/><path d="M' + cx + " " + (cy - 52) + " V" + (cy - 18) + '" stroke="' + T + '" stroke-width="3"/>';
      default: return "";
    }
  }

  /* ---------- Ropa ---------- */
  function torso(r, cx, top, alto, ancho) {
    var l = cx - ancho / 2, d = cx + ancho / 2, b = top + alto;
    var panza = r.cuerpo === "gordo" ? 10 : 2;
    var forma = "M" + (l + 6) + " " + top + " L" + (d - 6) + " " + top + " C" + (d + 4) + " " + (top + 8) + " " + (d + panza) + " " + (top + alto * 0.6) + " " + (d + 2) + " " + b +
      " L" + (l - 2) + " " + b + " C" + (l - panza) + " " + (top + alto * 0.6) + " " + (l - 4) + " " + (top + 8) + " " + (l + 6) + " " + top + "Z";
    var s = "", c = r.colorRopa;
    switch (r.ropa) {
      case "uniforme":
        s += '<path d="' + forma + '" fill="#FFFDF5" stroke="' + T + '" stroke-width="3.2"/>';
        s += '<path d="M' + (l - 1) + " " + (top + 6) + " L" + (cx - 9) + " " + (top + 4) + " L" + (cx - 2) + " " + b + " L" + (l - 2) + " " + b + 'Z" fill="#1F3F66" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
        s += '<path d="M' + (d + 1) + " " + (top + 6) + " L" + (cx + 9) + " " + (top + 4) + " L" + (cx + 2) + " " + b + " L" + (d + 2) + " " + b + 'Z" fill="#1F3F66" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
        s += '<path d="M' + cx + " " + (top + 2) + " l-5 6 l3 26 l2 4 l2 -4 l3 -26 Z" + '" fill="#C8312B" stroke="' + T + '" stroke-width="2.4" stroke-linejoin="round"/>';
        s += '<circle cx="' + (l + 10) + '" cy="' + (top + 20) + '" r="5" fill="#F4C430" stroke="' + T + '" stroke-width="2"/>';
        break;
      case "delantal":
        s += '<path d="' + forma + '" fill="' + c + '" stroke="' + T + '" stroke-width="3.2"/>';
        s += '<path d="M' + (l + 8) + " " + (top + 14) + " L" + (d - 8) + " " + (top + 14) + " L" + (d + 4) + " " + (b + 26) + " L" + (l - 4) + " " + (b + 26) + 'Z" fill="#FFF8E6" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
        s += '<path d="M' + (l + 8) + " " + (top + 14) + " L" + (l + 14) + " " + top + " M" + (d - 8) + " " + (top + 14) + " L" + (d - 14) + " " + top + '" stroke="' + T + '" stroke-width="3"/>';
        s += '<rect x="' + (cx - 12) + '" y="' + (b + 2) + '" width="24" height="14" rx="2" fill="#7FB3D5" stroke="' + T + '" stroke-width="2.4"/>';
        s += '<path d="M' + (l - 4) + " " + (b + 22) + " L" + (d + 4) + " " + (b + 22) + '" stroke="#C8312B" stroke-width="3" stroke-dasharray="5 4"/>';
        break;
      case "vestido":
        s += '<path d="' + forma + '" fill="' + c + '" stroke="' + T + '" stroke-width="3.2"/>';
        s += '<path d="M' + (l - 2) + " " + (b - 4) + " L" + (d + 2) + " " + (b - 4) + " L" + (d + 16) + " " + (b + 34) + " L" + (l - 16) + " " + (b + 34) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/>';
        s += '<path d="M' + (l - 16) + " " + (b + 34) + " L" + (d + 16) + " " + (b + 34) + " L" + (d + 2) + " " + (b - 4) + " L" + (l - 2) + " " + (b - 4) + 'Z" fill="url(#pt-blanco)" opacity=".7"/>';
        s += '<path d="M' + (cx - 12) + " " + top + " Q" + cx + " " + (top + 12) + " " + (cx + 12) + " " + top + '" fill="#FFF8E6" stroke="' + T + '" stroke-width="2.6"/>';
        break;
      case "overol":
        s += '<path d="' + forma + '" fill="#E9E2D0" stroke="' + T + '" stroke-width="3.2"/>';
        s += '<path d="M' + (cx - 16) + " " + (top + 14) + " L" + (cx + 16) + " " + (top + 14) + " L" + (d + 2) + " " + b + " L" + (l - 2) + " " + b + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
        s += '<path d="M' + (cx - 14) + " " + (top + 14) + " L" + (l + 8) + " " + top + " M" + (cx + 14) + " " + (top + 14) + " L" + (d - 8) + " " + top + '" stroke="' + c + '" stroke-width="6"/><circle cx="' + (cx - 11) + '" cy="' + (top + 18) + '" r="3" fill="#F4C430" stroke="' + T + '" stroke-width="1.6"/><circle cx="' + (cx + 11) + '" cy="' + (top + 18) + '" r="3" fill="#F4C430" stroke="' + T + '" stroke-width="1.6"/>';
        break;
      case "poleron":
        s += '<path d="M' + (cx - 22) + " " + (top - 4) + " C" + (cx - 28) + " " + (top - 18) + " " + (cx + 28) + " " + (top - 18) + " " + (cx + 22) + " " + (top - 4) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3"/>';
        s += '<path d="' + forma + '" fill="' + c + '" stroke="' + T + '" stroke-width="3.2"/>';
        s += '<path d="M' + (cx - 16) + " " + (b - 18) + " h32 l4 14 h-40 Z" + '" fill="none" stroke="' + T + '" stroke-width="2.4"/><path d="M' + (cx - 5) + " " + top + " v14 M" + (cx + 5) + " " + top + " v14" + '" stroke="#FFF8E6" stroke-width="2.4"/>';
        break;
      case "chaleco":
        s += '<path d="' + forma + '" fill="' + c + '" stroke="' + T + '" stroke-width="3.2"/>';
        for (var k = 1; k <= 3; k++) s += '<path d="M' + (l + 2) + " " + (b - k * 5) + " H" + (d - 2) + '" stroke="' + T + '" stroke-width="1.4" opacity=".45"/>';
        s += '<path d="M' + (cx - 12) + " " + top + " L" + cx + " " + (top + 16) + " L" + (cx + 12) + " " + top + '" fill="#FFF8E6" stroke="' + T + '" stroke-width="2.6" stroke-linejoin="round"/>';
        s += '<path d="M' + (l + 6) + " " + (top + 14) + " q8 6 4 22" + '" stroke="' + T + '" stroke-width="1.6" fill="none" opacity=".5"/>';
        break;
      default: // polera / camisa
        s += '<path d="' + forma + '" fill="' + c + '" stroke="' + T + '" stroke-width="3.2"/>';
        s += '<path d="M' + (cx - 11) + " " + top + " Q" + cx + " " + (top + 11) + " " + (cx + 11) + " " + top + '" fill="none" stroke="' + T + '" stroke-width="2.6"/>';
        if (r.estampado) s += '<circle cx="' + cx + '" cy="' + (top + alto * 0.48) + '" r="' + Math.min(10, ancho / 5) + '" fill="#FFF8E6" stroke="' + T + '" stroke-width="2.4"/><path d="M' + (cx - 4) + " " + (top + alto * 0.48) + " l3 3 l6 -7" + '" stroke="' + c + '" stroke-width="2.6" fill="none"/>';
    }
    // sombra de trama en el costado derecho
    s += '<path d="M' + (d - ancho * 0.3) + " " + (top + 2) + " L" + (d - 5) + " " + top + " C" + (d + 4) + " " + (top + 8) + " " + (d + panza) + " " + (top + alto * 0.6) + " " + (d + 2) + " " + b + " L" + (d - ancho * 0.25) + " " + b + 'Z" fill="url(#pt-tinta)" opacity=".16"/>';
    return s;
  }

  /* ---------- Accesorios ---------- */
  function accesorio(r, x, y) {
    switch (r.accesorio) {
      case "bolsa": return '<g transform="translate(' + x + " " + (y + 6) + ')"><path d="M-6 -6 C-6 -16 6 -16 6 -6" stroke="' + T + '" stroke-width="3" fill="none"/>' +
        '<path d="M-16 -4 H16 L13 30 H-13 Z" fill="#E9C46A" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/><path d="M-12 4 L12 26 M12 4 L-12 26 M-14 14 H14" stroke="' + T + '" stroke-width="1.4" opacity=".6"/>' +
        '<circle cx="-6" cy="-6" r="6" fill="#C8312B" stroke="' + T + '" stroke-width="2.4"/><path d="M4 -14 l6 -6 M6 -8 c6 -8 10 -6 8 2" stroke="#4F8A3C" stroke-width="3" fill="none"/><ellipse cx="6" cy="-6" rx="5" ry="7" fill="#7AA23A" stroke="' + T + '" stroke-width="2.4"/></g>';
      case "canasta": return '<g transform="translate(' + x + " " + (y + 4) + ')"><path d="M-16 -2 C-16 -22 16 -22 16 -2" stroke="#8C5A34" stroke-width="5" fill="none"/><path d="M-16 -2 C-16 -22 16 -22 16 -2" stroke="' + T + '" stroke-width="1.6" fill="none"/>' +
        '<ellipse cx="-6" cy="-4" rx="9" ry="6" fill="#E0A23A" stroke="' + T + '" stroke-width="2.4"/><ellipse cx="7" cy="-5" rx="9" ry="6" fill="#D99A2B" stroke="' + T + '" stroke-width="2.4"/>' +
        '<path d="M-20 -2 H20 L15 20 H-15 Z" fill="#C99A3A" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/><path d="M-18 6 H18 M-16 13 H16" stroke="' + T + '" stroke-width="1.6"/><path d="M-10 -2 L-8 20 M0 -2 V20 M10 -2 L8 20" stroke="' + T + '" stroke-width="1.2" opacity=".6"/></g>';
      case "mochila": return "";
      case "diario": return '<g transform="translate(' + x + " " + y + ') rotate(-12)"><rect x="-16" y="-20" width="30" height="38" fill="#FFF8E6" stroke="' + T + '" stroke-width="2.8"/><path d="M-12 -14 H10 M-12 -8 H10 M-12 -2 H2 M-12 4 H10 M-12 10 H6" stroke="' + T + '" stroke-width="1.8"/></g>';
      case "pelota": return '<g transform="translate(' + (x + 2) + " " + (y + 12) + ')"><circle r="13" fill="#FFF8E6" stroke="' + T + '" stroke-width="3"/><path d="M0 -6 L6 -2 L4 5 L-4 5 L-6 -2 Z" fill="' + T + '"/><path d="M0 -6 V-13 M6 -2 L12 -4 M4 5 L8 10 M-4 5 L-8 10 M-6 -2 L-12 -4" stroke="' + T + '" stroke-width="1.6"/></g>';
      case "tetera": return '<g transform="translate(' + x + " " + (y + 8) + ')"><path d="M12 -4 C22 -6 24 -14 26 -18" stroke="' + T + '" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M12 -4 C22 -6 24 -14 26 -18" stroke="#9AA3A8" stroke-width="2" fill="none"/>' +
        '<path d="M-14 -8 C-14 -24 14 -24 14 -8 C16 4 10 12 0 12 C-10 12 -16 4 -14 -8Z" fill="#9AA3A8" stroke="' + T + '" stroke-width="3"/><path d="M-6 -22 C-6 -28 6 -28 6 -22" stroke="' + T + '" stroke-width="3" fill="none"/><path d="M-8 -12 q2 -6 8 -8" stroke="#FFF" stroke-width="2.4" fill="none" opacity=".7"/></g>';
      case "cartera": return '<g transform="translate(' + x + " " + (y + 8) + ')"><path d="M-8 -4 C-8 -14 8 -14 8 -4" stroke="' + T + '" stroke-width="3" fill="none"/><rect x="-14" y="-4" width="28" height="20" rx="5" fill="#7A4E9C" stroke="' + T + '" stroke-width="3"/><circle cx="0" cy="3" r="2.6" fill="#F4C430" stroke="' + T + '" stroke-width="1.4"/></g>';
      default: return "";
    }
  }

  /* ---------- Ensamblaje del personaje ---------- */
  var MEDIDAS = {
    flaco: { ancho: 46, torso: 66, piernas: 66 },
    medio: { ancho: 58, torso: 60, piernas: 56 },
    gordo: { ancho: 80, torso: 64, piernas: 44 },
    nino:  { ancho: 46, torso: 44, piernas: 34 }
  };

  function svg(r, op) {
    op = op || {};
    var m = MEDIDAS[r.cuerpo] || MEDIDAS.medio;
    var cx = 80, piso = 262;
    var piesY = piso - 6;
    var cadera = piesY - m.piernas;
    var top = cadera - m.torso;
    var cy = top - 4 - 36;
    var l = cx - m.ancho / 2, d = cx + m.ancho / 2;
    var piel = r.piel, s = "";
    var falda = r.ropa === "vestido";

    // Brazos según pose
    var hI = [l + 5, top + 8], hD = [d - 5, top + 8];
    var bi, bd, mi, md, abI = false, abD = false;
    var pose = r.brazos || "abajo";
    if (pose === "saludo") { bi = [l - 10, top + 34]; mi = [l - 4, top + 58]; bd = [d + 16, top - 4]; md = [d + 18, top - 30]; abD = true; }
    else if (pose === "jarra") { bi = [l - 18, top + 24]; mi = [l - 2, top + 44]; bd = [d + 18, top + 24]; md = [d + 2, top + 44]; }
    else if (pose === "carga") { bi = [l - 10, top + 34]; mi = [l - 4, top + 58]; bd = [d + 14, top + 30]; md = [d + 22, top + 52]; }
    else if (pose === "alza") { bi = [l - 16, top - 6]; mi = [l - 18, top - 34]; bd = [d + 16, top - 6]; md = [d + 18, top - 34]; abI = abD = true; }
    else if (pose === "explica") { bi = [l - 10, top + 34]; mi = [l - 4, top + 58]; bd = [d + 22, top + 20]; md = [d + 30, top + 2]; abD = true; }
    else { bi = [l - 8, top + 34]; mi = [l - 2, top + 60]; bd = [d + 8, top + 34]; md = [d + 2, top + 60]; }
    var manga = r.ropa === "uniforme" ? "#1F3F66" : r.ropa === "overol" ? "#E9E2D0" : r.ropa === "delantal" ? r.colorRopa : r.colorRopa;

    s += '<ellipse cx="' + cx + '" cy="' + (piso - 2) + '" rx="' + (m.ancho * 0.75 + 8) + '" ry="6" fill="' + T + '" opacity=".22"/>';
    s += '<g class="ps-cuerpo">';
    s += '<g class="ps-pelo-atras">' + peloAtras(r, cx, cy) + "</g>";
    // mochila detrás
    if (r.accesorio === "mochila") s += '<rect x="' + (l - 10) + '" y="' + (top + 4) + '" width="' + (m.ancho + 20) + '" height="' + (m.torso - 4) + '" rx="12" fill="' + (r.colorAcc || "#C8312B") + '" stroke="' + T + '" stroke-width="3"/>';
    // piernas
    var colPierna = falda ? piel : r.colorPantalon;
    var anchoPierna = falda ? 9 : r.cuerpo === "gordo" ? 19 : 15;
    s += tubo([[cx - 11, cadera - 2], [cx - 12, piesY - 4]], anchoPierna, colPierna) + tubo([[cx + 11, cadera - 2], [cx + 12, piesY - 4]], anchoPierna, colPierna);
    if (r.falda && !falda) s += "";
    // zapatos
    var z = r.colorZapato || "#5A341C";
    s += '<path d="M' + (cx - 28) + " " + piso + " C" + (cx - 28) + " " + (piesY - 8) + " " + (cx - 18) + " " + (piesY - 10) + " " + (cx - 6) + " " + (piesY - 8) + " L" + (cx - 4) + " " + piso + 'Z" fill="' + z + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
    s += '<path d="M' + (cx + 28) + " " + piso + " C" + (cx + 28) + " " + (piesY - 8) + " " + (cx + 18) + " " + (piesY - 10) + " " + (cx + 6) + " " + (piesY - 8) + " L" + (cx + 4) + " " + piso + 'Z" fill="' + z + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
    // brazos detrás del torso (mangas)
    s += tubo([hI, bi, mi], 12, manga) + tubo([hD, bd, md], 12, manga);
    // torso
    s += torso(r, cx, top, m.torso, m.ancho);
    // tirantes de mochila
    if (r.accesorio === "mochila") s += '<path d="M' + (l + 6) + " " + top + " L" + (l + 4) + " " + (top + m.torso - 10) + " M" + (d - 6) + " " + top + " L" + (d - 4) + " " + (top + m.torso - 10) + '" stroke="' + T + '" stroke-width="6"/><path d="M' + (l + 6) + " " + top + " L" + (l + 4) + " " + (top + m.torso - 10) + " M" + (d - 6) + " " + top + " L" + (d - 4) + " " + (top + m.torso - 10) + '" stroke="' + (r.colorAcc || "#C8312B") + '" stroke-width="3"/>';
    // manos
    s += manito(mi[0], mi[1], piel, abI) + manito(md[0], md[1], piel, abD);
    if (pose === "carga" || (pose === "abajo" && r.accesorio && r.accesorio !== "mochila")) s += accesorio(r, md[0], md[1]);
    // cuello
    s += '<rect x="' + (cx - 8) + '" y="' + (top - 8) + '" width="16" height="12" fill="' + piel + '" stroke="' + T + '" stroke-width="2.6"/>';
    // cabeza
    s += '<g class="ps-cabeza">';
    s += '<ellipse cx="' + (cx - 36) + '" cy="' + (cy + 4) + '" rx="7" ry="10" fill="' + piel + '" stroke="' + T + '" stroke-width="2.8"/><ellipse cx="' + (cx + 36) + '" cy="' + (cy + 4) + '" rx="7" ry="10" fill="' + piel + '" stroke="' + T + '" stroke-width="2.8"/>';
    s += '<path d="M' + cx + " " + (cy - 38) + " C" + (cx + 28) + " " + (cy - 38) + " " + (cx + 38) + " " + (cy - 18) + " " + (cx + 37) + " " + (cy + 6) + " C" + (cx + 36) + " " + (cy + 30) + " " + (cx + 20) + " " + (cy + 40) + " " + cx + " " + (cy + 40) + " C" + (cx - 20) + " " + (cy + 40) + " " + (cx - 36) + " " + (cy + 30) + " " + (cx - 37) + " " + (cy + 6) + " C" + (cx - 38) + " " + (cy - 18) + " " + (cx - 28) + " " + (cy - 38) + " " + cx + " " + (cy - 38) + 'Z" fill="' + piel + '" stroke="' + T + '" stroke-width="3.2"/>';
    s += '<path d="M' + (cx + 20) + " " + (cy - 30) + " C" + (cx + 36) + " " + (cy - 14) + " " + (cx + 38) + " " + (cy + 18) + " " + (cx + 18) + " " + (cy + 36) + " C" + (cx + 30) + " " + (cy + 16) + " " + (cx + 30) + " " + (cy - 10) + " " + (cx + 20) + " " + (cy - 30) + 'Z" fill="url(#pt-fino)" opacity=".14"/>';
    s += cara(r, cx, cy);
    s += peloFrente(r, cx, cy);
    s += sombrero(r, cx, cy);
    s += "</g></g>";

    var ritmo = (3 + ((r.semilla || 1) % 7) * 0.25).toFixed(2) + "s";
    var desf = "-" + (((r.semilla || 1) % 11) * 0.37).toFixed(2) + "s";
    var voltear = op.voltear ? ' transform="translate(160 0) scale(-1 1)"' : "";
    return '<svg class="personaje' + (op.clase ? " " + op.clase : "") + '" viewBox="-20 -30 200 300" style="--ritmo:' + ritmo + ";--desfase:" + desf + '" role="img" aria-label="' + DDH.esc(r.nombre || "Personaje") + '">' +
      '<g filter="url(#trazo1)"' + voltear + ">" + s + "</g></svg>";
  }

  /* ---------- Elenco fijo ---------- */
  var ELENCO = [
    { id: "juanita", nombre: "La señora Juanita", rol: "feriante", cuerpo: "gordo", piel: PIELES[2], pelo: "mono", colorPelo: "#2B1B12", sombrero: "panuelo", colorSombrero: "#C8312B", ropa: "delantal", colorRopa: "#4F8A3C", colorPantalon: "#5C5C66", accesorio: "canasta", brazos: "carga", expresion: "feliz", nariz: "redonda" },
    { id: "lucho", nombre: "Don Lucho", rol: "micrero", cuerpo: "gordo", piel: PIELES[1], pelo: "pelado", colorPelo: "#5A3720", sombrero: "jockey", colorSombrero: "#2F6690", ropa: "polera", colorRopa: "#7FB3D5", colorPantalon: "#4A3A2A", vello: "bigote", accesorio: null, brazos: "jarra", expresion: "picaro", nariz: "papa" },
    { id: "cote", nombre: "La Coté", rol: "estudiante", cuerpo: "flaco", piel: PIELES[1], pelo: "trenzas", colorPelo: "#5A3720", sombrero: null, ropa: "uniforme", colorRopa: "#1F3F66", colorPantalon: "#1F3F66", accesorio: "mochila", colorAcc: "#C8312B", brazos: "explica", expresion: "feliz", nariz: "redonda", colorZapato: "#1E140D" },
    { id: "benja", nombre: "El Benja", rol: "niño del barrio", cuerpo: "nino", piel: PIELES[3], pelo: "corto", colorPelo: "#2B1B12", sombrero: "jockey", colorSombrero: "#C8312B", ropa: "polera", colorRopa: "#F4C430", estampado: true, colorPantalon: "#2F4F7F", accesorio: "pelota", brazos: "abajo", expresion: "picaro", nariz: "redonda" },
    { id: "chela", nombre: "La tía Chela", rol: "vecina", cuerpo: "medio", piel: PIELES[0], pelo: "crespo", colorPelo: "#7A2E1C", sombrero: null, ropa: "vestido", colorRopa: "#7A4E9C", lentes: true, accesorio: "cartera", brazos: "carga", expresion: "sorprendido", nariz: "larga" },
    { id: "tito", nombre: "Don Tito", rol: "campesino", cuerpo: "flaco", piel: PIELES[2], pelo: "corto", colorPelo: "#9B9690", sombrero: "boina", colorSombrero: "#1F3F66", ropa: "chaleco", colorRopa: "#8C5A34", colorPantalon: "#3E5E3A", vello: "barba", accesorio: null, brazos: "abajo", expresion: "neutro", nariz: "larga" },
    { id: "rosa", nombre: "La abuela Rosa", rol: "abuelita", cuerpo: "medio", piel: PIELES[1], pelo: "mono", colorPelo: "#D9D4CB", sombrero: null, ropa: "chaleco", colorRopa: "#C2552D", colorPantalon: "#5C5C66", lentes: true, accesorio: "tetera", brazos: "carga", expresion: "feliz", nariz: "redonda" },
    { id: "pato", nombre: "El Pato", rol: "compañero de curso", cuerpo: "flaco", piel: PIELES[4], pelo: "chasquilla", colorPelo: "#2B1B12", sombrero: null, ropa: "poleron", colorRopa: "#4F8A3C", colorPantalon: "#1F3F66", accesorio: null, brazos: "jarra", expresion: "preocupado", nariz: "redonda" },
    { id: "nelson", nombre: "Don Nelson", rol: "maestro chasquilla", cuerpo: "medio", piel: PIELES[3], pelo: "corto", colorPelo: "#2B1B12", sombrero: "casco", ropa: "overol", colorRopa: "#2F6690", colorPantalon: "#2F6690", vello: "bigote", accesorio: null, brazos: "explica", expresion: "enojado", nariz: "papa" },
    { id: "ines", nombre: "La profesora Inés", rol: "profesora", cuerpo: "medio", piel: PIELES[1], pelo: "mono", colorPelo: "#5A3720", sombrero: null, ropa: "chaleco", colorRopa: "#3E7C8C", colorPantalon: "#4A3A2A", lentes: true, accesorio: "diario", brazos: "explica", expresion: "feliz", nariz: "redonda" },
    { id: "hugo", nombre: "El profe Hugo", rol: "entrenador", cuerpo: "medio", piel: PIELES[2], pelo: "corto", colorPelo: "#2B1B12", sombrero: "jockey", colorSombrero: "#C8312B", ropa: "poleron", colorRopa: "#2F6690", colorPantalon: "#1F3F66", vello: "bigote", accesorio: null, brazos: "jarra", expresion: "neutro", nariz: "papa" },
    { id: "mari", nombre: "La Mari", rol: "almacenera", cuerpo: "medio", piel: PIELES[2], pelo: "largo", colorPelo: "#2B1B12", sombrero: null, ropa: "delantal", colorRopa: "#E07A4F", colorPantalon: "#4A3A2A", accesorio: "bolsa", brazos: "carga", expresion: "picaro", nariz: "redonda" }
  ];
  ELENCO.forEach(function (p, i) { p.semilla = i * 7 + 3; });

  var NOMBRES_F = ["La Yoli", "Doña Gladys", "La Javi", "La Ignacia", "Doña Eliana", "La Antonia", "La Cata", "Doña Norma"];
  var NOMBRES_M = ["Don Washington", "El Maikol", "El Feña", "Don Segundo", "El Tomi", "El Cristóbal", "Don Hernán", "El Vicho"];

  function aleatorio(az, op) {
    az = az || DDH.azar; op = op || {};
    var fem = op.genero ? op.genero === "f" : az.num() < 0.5;
    var cuerpo = op.cuerpo || az.uno(["flaco", "medio", "gordo", "nino", "medio"]);
    var pelo = fem ? az.uno(["largo", "trenzas", "mono", "crespo", "chasquilla"]) : az.uno(["corto", "crespo", "chasquilla", "pelado", "corto"]);
    var ropa = cuerpo === "nino" ? az.uno(["polera", "poleron", "uniforme"]) : az.uno(fem ? ["polera", "delantal", "vestido", "chaleco", "poleron", "uniforme"] : ["polera", "delantal", "chaleco", "poleron", "overol", "uniforme"]);
    return {
      id: "azar" + az.entero(0, 99999),
      nombre: op.nombre || az.uno(fem ? NOMBRES_F : NOMBRES_M),
      cuerpo: cuerpo,
      piel: az.uno(PIELES),
      pelo: pelo,
      colorPelo: pelo === "pelado" ? "#9B9690" : az.uno(PELOS),
      sombrero: az.num() < 0.45 ? az.uno(["jockey", "gorro", "panuelo", "boina"]) : null,
      colorSombrero: az.uno(ROPA),
      ropa: ropa,
      colorRopa: az.uno(ROPA),
      colorPantalon: az.uno(PANTALON),
      estampado: az.num() < 0.3,
      vello: !fem && cuerpo !== "nino" && az.num() < 0.35 ? az.uno(["bigote", "barba"]) : null,
      lentes: az.num() < 0.25,
      accesorio: az.num() < 0.55 ? az.uno(["bolsa", "canasta", "mochila", "diario", "pelota", "cartera"]) : null,
      colorAcc: az.uno(ROPA),
      brazos: op.brazos || az.uno(["abajo", "jarra", "carga", "explica", "saludo"]),
      expresion: op.expresion || az.uno(["feliz", "neutro", "sorprendido", "preocupado", "picaro", "enojado"]),
      nariz: az.uno(["redonda", "larga", "papa"]),
      semilla: az.entero(1, 999)
    };
  }

  /* Variación de un integrante del elenco: misma identidad, distinta ropa/pose/ánimo */
  function variar(base, az, op) {
    az = az || DDH.azar; op = op || {};
    var r = JSON.parse(JSON.stringify(base));
    if (az.num() < 0.6) r.colorRopa = az.uno(ROPA);
    r.expresion = op.expresion || az.uno(["feliz", "neutro", "sorprendido", "preocupado", "picaro", "enojado"]);
    r.brazos = op.brazos || (r.accesorio && r.accesorio !== "mochila" && az.num() < 0.5 ? "carga" : az.uno(["abajo", "jarra", "explica", "saludo", "alza"]));
    r.semilla = az.entero(1, 999);
    return r;
  }

  DDH.Personajes = {
    svg: svg,
    elenco: ELENCO,
    aleatorio: aleatorio,
    variar: variar,
    buscar: function (id) { return ELENCO.filter(function (p) { return p.id === id; })[0]; }
  };
})();
;

/* ===== js/arte/escenarios.js ===== */
/* =========================================================
   Del dicho al hecho · arte/escenarios.js
   Escenarios chilenos reutilizables (SVG 800x450):
   feria, cerro porteño, campo, paradero, plaza de armas,
   cocina, liceo y caleta. Cada uno admite hora del día.

     DDH.Escenarios.svg(clave, { hora, azar })
     DDH.Escenarios.lista  -> [{clave, nombre}]
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var T = "#1E140D";
  var EST = ' stroke="' + T + '" stroke-width="3" stroke-linejoin="round"';

  var HORAS = {
    manana:    { cielo: ["#9FD3EC", "#FFF4D6"], sol: "#FFE27A", solY: 90,  luz: 0, tinte: null },
    tarde:     { cielo: ["#6FA8D6", "#DDEFF7"], sol: "#FFF1A8", solY: 60,  luz: 0, tinte: null },
    atardecer: { cielo: ["#E9764A", "#FFD58A"], sol: "#FFB347", solY: 150, luz: 1, tinte: "#E9764A" }
  };

  var nCielo = 0;
  function cielo(h, id) {
    id = id + "-" + (++nCielo);
    return '<defs><linearGradient id="cielo-' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + h.cielo[0] + '"/><stop offset="1" stop-color="' + h.cielo[1] + '"/></linearGradient></defs>' +
      '<rect width="800" height="450" fill="url(#cielo-' + id + ')"/>' +
      '<rect width="800" height="450" fill="url(#pt-blanco)" opacity=".18"/>';
  }
  function sol(x, y, h) {
    return '<circle cx="' + x + '" cy="' + y + '" r="70" fill="url(#brillo-sol)" opacity=".8"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="34" fill="' + h.sol + '"' + EST + "/>" +
      '<g stroke="' + T + '" stroke-width="3" stroke-linecap="round">' +
      [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) {
        var r = (a * Math.PI) / 180;
        return '<line x1="' + (x + Math.cos(r) * 44).toFixed(1) + '" y1="' + (y + Math.sin(r) * 44).toFixed(1) + '" x2="' + (x + Math.cos(r) * 56).toFixed(1) + '" y2="' + (y + Math.sin(r) * 56).toFixed(1) + '"/>';
      }).join("") + "</g>";
  }
  function nube(x, y, e) {
    e = e || 1;
    return '<g transform="translate(' + x + " " + y + ") scale(" + e + ')"><path d="M0 30 C-6 12 14 0 28 8 C34 -8 64 -8 70 8 C86 0 104 12 96 30 Z" fill="#FFFDF5"' + EST + '/><path d="M10 28 C30 32 70 32 90 28" stroke="#C9D8E0" stroke-width="3" fill="none"/></g>';
  }
  function gaviota(x, y, e) {
    e = e || 1;
    return '<path d="M' + x + " " + y + " q" + 9 * e + " " + -9 * e + " " + 18 * e + " 0 q" + 9 * e + " " + -9 * e + " " + 18 * e + ' 0" fill="none" stroke="' + T + '" stroke-width="3" stroke-linecap="round"/>';
  }
  function alamo(x, base, alto, color) {
    return '<rect x="' + (x - 4) + '" y="' + (base - 22) + '" width="8" height="22" fill="#6B4226"' + EST + "/>" +
      '<path d="M' + x + " " + (base - alto) + " C" + (x + 22) + " " + (base - alto * 0.7) + " " + (x + 20) + " " + (base - 30) + " " + x + " " + (base - 18) + " C" + (x - 20) + " " + (base - 30) + " " + (x - 22) + " " + (base - alto * 0.7) + " " + x + " " + (base - alto) + 'Z" fill="' + (color || "#4F8A3C") + '"' + EST + "/>" +
      '<path d="M' + (x + 4) + " " + (base - alto + 14) + " C" + (x + 16) + " " + (base - alto * 0.6) + " " + (x + 14) + " " + (base - 40) + " " + (x + 2) + " " + (base - 24) + '" fill="url(#pt-tinta)" opacity=".25"/>';
  }
  function arbol(x, base, r, color) {
    return '<path d="M' + (x - 7) + " " + base + " L" + (x - 5) + " " + (base - r) + " L" + (x + 5) + " " + (base - r) + " L" + (x + 7) + " " + base + 'Z" fill="#6B4226"' + EST + "/>" +
      '<path d="M' + (x - r) + " " + (base - r) + " C" + (x - r * 1.3) + " " + (base - r * 2.2) + " " + (x - r * 0.2) + " " + (base - r * 2.8) + " " + x + " " + (base - r * 2.4) + " C" + (x + r * 0.4) + " " + (base - r * 2.9) + " " + (x + r * 1.4) + " " + (base - r * 2.1) + " " + (x + r) + " " + (base - r) + " C" + (x + r * 0.6) + " " + (base - r * 0.7) + " " + (x - r * 0.6) + " " + (base - r * 0.7) + " " + (x - r) + " " + (base - r) + 'Z" fill="' + (color || "#5E9A45") + '"' + EST + "/>" +
      '<ellipse cx="' + (x + r * 0.4) + '" cy="' + (base - r * 1.5) + '" rx="' + r * 0.45 + '" ry="' + r * 0.55 + '" fill="url(#pt-tinta)" opacity=".2"/>';
  }
  function palmera(x, base, alto) {
    var s = '<path d="M' + (x - 9) + " " + base + " C" + (x - 7) + " " + (base - alto * 0.5) + " " + (x - 6) + " " + (base - alto * 0.8) + " " + (x - 4) + " " + (base - alto) + " L" + (x + 4) + " " + (base - alto) + " C" + (x + 6) + " " + (base - alto * 0.8) + " " + (x + 9) + " " + (base - alto * 0.5) + " " + (x + 11) + " " + base + 'Z" fill="#8C6A4A"' + EST + "/>";
    for (var i = 1; i < 8; i++) s += '<path d="M' + (x - 8) + " " + (base - (alto * i) / 8) + " h18" + '" stroke="' + T + '" stroke-width="1.6" opacity=".5"/>';
    var y = base - alto;
    [[-70, 30], [-55, -10], [-20, -34], [20, -34], [55, -10], [70, 30], [-36, 44], [36, 44]].forEach(function (h) {
      s += '<path d="M' + x + " " + y + " Q" + (x + h[0] * 0.6) + " " + (y + h[1] * 0.4 - 26) + " " + (x + h[0]) + " " + (y + h[1]) + " Q" + (x + h[0] * 0.5) + " " + (y + h[1] * 0.5 - 10) + " " + x + " " + y + 'Z" fill="#4F8A3C"' + EST + "/>";
    });
    return s;
  }
  function casa(x, base, an, al, color, techo, ventanas) {
    var s = '<rect x="' + x + '" y="' + (base - al) + '" width="' + an + '" height="' + al + '" fill="' + color + '"' + EST + "/>";
    s += '<path d="M' + (x - 6) + " " + (base - al) + " L" + (x + an / 2) + " " + (base - al - an * 0.32) + " L" + (x + an + 6) + " " + (base - al) + 'Z" fill="' + (techo || "#B9472A") + '"' + EST + "/>";
    var nv = ventanas || 1;
    for (var i = 0; i < nv; i++) {
      var vx = x + (an / (nv + 1)) * (i + 1) - 7;
      s += '<rect x="' + vx + '" y="' + (base - al + al * 0.25) + '" width="14" height="16" fill="#FFF3B0"' + EST + '/><path d="M' + (vx + 7) + " " + (base - al + al * 0.25) + " v16" + '" stroke="' + T + '" stroke-width="2"/>';
    }
    s += '<rect x="' + (x + an * 0.62) + '" y="' + (base - al) + '" width="' + an * 0.38 + '" height="' + al + '" fill="url(#pt-tinta)" opacity=".14"/>';
    return s;
  }
  function suelo(y, color, rayado) {
    return '<rect x="-10" y="' + y + '" width="820" height="' + (460 - y) + '" fill="' + color + '"' + EST + "/>" +
      (rayado ? '<rect x="-10" y="' + y + '" width="820" height="' + (460 - y) + '" fill="url(#pt-fino)" opacity=".12"/>' : "");
  }

  /* ---------- Escenarios ---------- */
  var E = {};

  E.feria = function (h, az) {
    var s = cielo(h, "feria") + sol(680, h.solY, h) + nube(80, 50, 0.9) + nube(420, 30, 0.7);
    // edificios lejanos
    s += '<g opacity=".9">' + [[0, 170, 90], [100, 150, 70], [180, 190, 60], [520, 160, 80], [610, 140, 100], [720, 180, 90]].map(function (b) {
      return '<rect x="' + b[0] + '" y="' + (300 - b[1]) + '" width="' + b[2] + '" height="' + b[1] + '" fill="#B9C7CF"' + EST + "/>" +
        '<rect x="' + b[0] + '" y="' + (300 - b[1]) + '" width="' + b[2] + '" height="' + b[1] + '" fill="url(#pt-fino)" opacity=".15"/>';
    }).join("") + "</g>";
    s += suelo(330, "#9A9A92", true);
    s += '<path d="M0 400 H800" stroke="#FFF8E6" stroke-width="6" stroke-dasharray="40 30"/>';
    // puestos con toldos a rayas
    var colores = az.mezclar([["#C8312B", "#FFF8E6"], ["#2F6690", "#FFF8E6"], ["#4F8A3C", "#F4C430"], ["#D99A2B", "#C8312B"], ["#7A4E9C", "#FFF8E6"]]);
    var frutas = [["#C8312B", "TOMATES"], ["#3E6B2E", "PALTAS"], ["#F4C430", "CHOCLOS"], ["#E07A4F", "DURAZNOS"], ["#7AA23A", "LECHUGAS"], ["#F4C430", "PLÁTANOS"]];
    frutas = az.mezclar(frutas);
    for (var i = 0; i < 4; i++) {
      var x = 10 + i * 200, c = colores[i];
      s += '<rect x="' + (x + 8) + '" y="200" width="8" height="140" fill="#8C6A4A"' + EST + '/><rect x="' + (x + 168) + '" y="200" width="8" height="140" fill="#8C6A4A"' + EST + "/>";
      var toldo = "M" + x + " 210 L" + (x + 20) + " 160 L" + (x + 164) + " 160 L" + (x + 184) + " 210";
      s += '<path d="' + toldo + ' Z" fill="' + c[1] + '"' + EST + "/>";
      for (var k = 0; k < 6; k += 2) {
        var a = x + 20 + k * 24, b = a + 24;
        s += '<path d="M' + (x + (k * 184) / 6) + " 210 L" + a + " 160 L" + b + " 160 L" + (x + ((k + 1) * 184) / 6) + ' 210 Z" fill="' + c[0] + '" stroke="' + T + '" stroke-width="2"/>';
      }
      s += '<path d="M' + x + " 210" + [0, 1, 2, 3, 4, 5].map(function (j) { return " q" + 184 / 12 + " 14 " + 184 / 6 + " 0"; }).join("") + '" fill="' + c[0] + '"' + EST + "/>";
      // mesón y cajones
      s += '<rect x="' + (x + 4) + '" y="276" width="176" height="18" fill="#C99A3A"' + EST + "/>";
      var f = frutas[i];
      for (var j = 0; j < 3; j++) {
        var cx0 = x + 14 + j * 56;
        s += '<rect x="' + cx0 + '" y="250" width="50" height="26" fill="#D9A877"' + EST + '/><path d="M' + cx0 + " 263 h50" + '" stroke="' + T + '" stroke-width="1.6"/>';
        for (var q = 0; q < 4; q++) s += '<circle cx="' + (cx0 + 8 + q * 11) + '" cy="248" r="7" fill="' + (j === 1 ? frutas[(i + 2) % 6][0] : f[0]) + '" stroke="' + T + '" stroke-width="2.2"/>';
      }
      // letrero de precio
      var precio = az.uno(["$990", "$1.000", "$1.500", "$790", "3x$1.000", "$500"]);
      s += '<g transform="translate(' + (x + 110) + " 224) rotate(" + az.entre(-8, 8).toFixed(1) + ')"><rect x="-38" y="-14" width="76" height="30" fill="#FFF8E6"' + EST + '/><text x="0" y="1" text-anchor="middle" font-family="Rotulo, Impact" font-size="11" fill="' + T + '">' + f[1] + '</text><text x="0" y="13" text-anchor="middle" font-family="Titular, Arial Black" font-size="11" fill="#C8312B">' + precio + " KG</text></g>";
    }
    return s;
  };

  E.cerro = function (h, az) {
    var s = cielo(h, "cerro") + sol(110, h.solY, h) + nube(520, 40, 0.8) + gaviota(300, 70) + gaviota(340, 90, 0.7) + gaviota(620, 110, 0.8);
    // mar
    s += '<rect x="-10" y="300" width="820" height="160" fill="#2F6690"' + EST + "/>";
    for (var w = 0; w < 6; w++) s += '<path d="M' + (20 + w * 140) + " " + (330 + (w % 2) * 30) + " q15 -10 30 0 q15 10 30 0" + '" stroke="#FFF8E6" stroke-width="3" fill="none" opacity=".8"/>';
    // cerros
    s += '<path d="M260 460 L260 230 C330 170 420 120 520 110 C640 100 740 140 820 180 L820 460Z" fill="#8DBF5A"' + EST + "/>";
    s += '<path d="M260 460 L260 230 C330 170 420 120 520 110 C640 100 740 140 820 180 L820 460Z" fill="url(#pt-tinta)" opacity=".08"/>';
    var colores = az.mezclar(["#F4C430", "#C8312B", "#2F6690", "#E07A4F", "#7A4E9C", "#4F8A3C", "#7FB3D5", "#FFF8E6", "#D99A2B", "#C2552D", "#E98A7A", "#3E7C8C"]);
    var filas = [[300, 270, 5], [380, 220, 5], [470, 170, 4], [560, 150, 4], [330, 340, 5], [430, 300, 5]];
    var n = 0;
    filas.forEach(function (f) {
      for (var i = 0; i < f[2]; i++) {
        var x = f[0] + i * 70, al = 46 + ((i * 17 + f[1]) % 24);
        if (x > 790) continue;
        s += casa(x, f[1] + 60, 56, al, colores[n % colores.length], n % 3 ? "#B9472A" : "#6B7B8A", 1 + (n % 2));
        n++;
      }
    });
    // ascensor
    s += '<path d="M250 450 L420 200" stroke="' + T + '" stroke-width="10"/><path d="M250 450 L420 200" stroke="#8C6A4A" stroke-width="5"/>';
    s += '<g transform="translate(330 320) rotate(-34)"><rect x="-26" y="-22" width="52" height="40" fill="#C8312B"' + EST + '/><rect x="-20" y="-16" width="16" height="14" fill="#FFF3B0"' + EST + '/><rect x="4" y="-16" width="16" height="14" fill="#FFF3B0"' + EST + "/></g>";
    s += '<rect x="400" y="176" width="60" height="40" fill="#FFF8E6"' + EST + '/><path d="M396 176 h68 l-6 -12 h-56 Z" fill="#6B7B8A"' + EST + "/>";
    // botecito
    s += '<g transform="translate(120 360)"><path d="M-40 0 H40 L28 20 H-28 Z" fill="#F4C430"' + EST + '/><path d="M0 0 V-40 L26 -6 Z" fill="#FFF8E6"' + EST + "/></g>";
    return s;
  };

  E.campo = function (h, az) {
    var s = cielo(h, "campo") + sol(620, h.solY, h) + nube(140, 60, 0.8) + nube(420, 40, 0.6);
    // cordillera nevada
    s += '<path d="M-10 270 L60 170 L120 210 L210 110 L290 200 L360 140 L440 220 L540 120 L640 200 L720 150 L810 230 L810 300 L-10 300Z" fill="#7B8FB0"' + EST + "/>";
    s += '<path d="M190 132 L210 110 L232 136 L220 130 L210 142 L200 130Z M520 140 L540 120 L562 144 L548 138 L538 150 L528 138Z M345 156 L360 140 L376 158 L362 154 L354 162Z M705 165 L720 150 L738 170 L724 166 L716 174Z" fill="#FFFDF5" stroke="' + T + '" stroke-width="2.4" stroke-linejoin="round"/>';
    s += '<path d="M-10 270 L60 170 L120 210 L210 110 L290 200 L360 140 L440 220 L540 120 L640 200 L720 150 L810 230 L810 300 L-10 300Z" fill="url(#pt-blanco)" opacity=".35"/>';
    // lomas
    s += '<path d="M-10 300 C120 250 260 270 400 290 C540 260 680 250 810 280 L810 460 L-10 460Z" fill="#8DBF5A"' + EST + "/>";
    s += '<path d="M-10 340 C150 320 300 330 460 350 C600 330 700 330 810 340 L810 460 L-10 460Z" fill="#C9B458"' + EST + "/>";
    s += '<path d="M-10 340 C150 320 300 330 460 350 C600 330 700 330 810 340 L810 460 L-10 460Z" fill="url(#rayado)" opacity=".12"/>';
    // álamos
    [40, 80, 700, 745, 785].forEach(function (x, i) { s += alamo(x, 300 + (i % 2) * 6, 140 + (i % 3) * 14); });
    // rancho de adobe con corredor
    var rx = az.entero(230, 330);
    s += '<rect x="' + rx + '" y="250" width="220" height="90" fill="url(#adobe)"' + EST + "/>";
    s += '<path d="M' + (rx - 30) + " 260 L" + (rx + 20) + " 212 L" + (rx + 200) + " 212 L" + (rx + 250) + ' 260Z" fill="url(#teja)"' + EST + "/>";
    s += '<rect x="' + (rx - 24) + '" y="258" width="268" height="8" fill="#8C6A4A"' + EST + "/>";
    [0, 1, 2, 3].forEach(function (k) { s += '<rect x="' + (rx - 18 + k * 84) + '" y="264" width="8" height="76" fill="#8C6A4A"' + EST + "/>"; });
    s += '<rect x="' + (rx + 92) + '" y="282" width="36" height="58" fill="#6B4226"' + EST + '/><rect x="' + (rx + 30) + '" y="282" width="34" height="26" fill="#2F6690"' + EST + '/><rect x="' + (rx + 156) + '" y="282" width="34" height="26" fill="#2F6690"' + EST + "/>";
    // cerco
    s += '<path d="M-10 368 H810 M-10 392 H810" stroke="' + T + '" stroke-width="7"/><path d="M-10 368 H810 M-10 392 H810" stroke="#A67C52" stroke-width="3.5"/>';
    for (var x = 10; x < 800; x += 60) s += '<rect x="' + x + '" y="356" width="10" height="52" fill="#8C6A4A"' + EST + "/>";
    return s;
  };

  E.paradero = function (h, az) {
    var s = cielo(h, "paradero") + sol(140, h.solY, h) + nube(500, 50, 0.9);
    var cols = az.mezclar(["#E9C46A", "#E07A4F", "#7FB3D5", "#D9A877", "#B9C7CF", "#C9B458"]);
    [[-10, 200, 150], [140, 160, 130], [270, 230, 110], [380, 180, 150], [530, 220, 120], [650, 170, 160]].forEach(function (b, i) {
      s += '<rect x="' + b[0] + '" y="' + (330 - b[1]) + '" width="' + b[2] + '" height="' + b[1] + '" fill="' + cols[i] + '"' + EST + "/>";
      for (var y = 330 - b[1] + 16; y < 310; y += 34) for (var x = b[0] + 14; x < b[0] + b[2] - 20; x += 32) s += '<rect x="' + x + '" y="' + y + '" width="18" height="20" fill="#DDEFF7"' + EST + "/>";
      s += '<rect x="' + (b[0] + b[2] * 0.66) + '" y="' + (330 - b[1]) + '" width="' + b[2] * 0.34 + '" height="' + b[1] + '" fill="url(#pt-tinta)" opacity=".13"/>';
    });
    s += suelo(330, "#C9C2B0", false) + '<rect x="-10" y="380" width="820" height="80" fill="#6E6E68"' + EST + '/><path d="M0 420 H800" stroke="#F4C430" stroke-width="5" stroke-dasharray="36 24"/>';
    // paradero
    s += '<rect x="80" y="230" width="8" height="104" fill="#5C5C66"' + EST + '/><rect x="250" y="230" width="8" height="104" fill="#5C5C66"' + EST + "/>";
    s += '<path d="M64 238 L272 238 L282 222 L74 222Z" fill="#4F8A3C"' + EST + "/>";
    s += '<rect x="96" y="250" width="146" height="60" fill="#DDEFF7" fill-opacity=".55"' + EST + '/><rect x="110" y="296" width="118" height="10" fill="#8C6A4A"' + EST + "/>";
    s += '<g transform="translate(300 200)"><rect x="-4" y="0" width="8" height="134" fill="#5C5C66"' + EST + '/><rect x="-28" y="-30" width="56" height="34" rx="4" fill="#2F6690"' + EST + '/><text x="0" y="-8" text-anchor="middle" font-family="Rotulo, Impact" font-size="12" fill="#FFF8E6">PARADERO</text></g>';
    // micro
    var num = az.uno(["210", "101", "405", "B07", "D18", "116"]);
    var colMicro = az.uno(["#C8312B", "#F4C430", "#2F6690", "#FFF8E6"]);
    s += '<g transform="translate(' + az.entero(430, 500) + ' 264)"><rect x="0" y="0" width="300" height="118" rx="14" fill="' + colMicro + '"' + EST + "/>" +
      '<rect x="12" y="14" width="56" height="46" rx="6" fill="#DDEFF7"' + EST + "/>" +
      [80, 134, 188, 242].map(function (x) { return '<rect x="' + x + '" y="14" width="46" height="40" rx="4" fill="#DDEFF7"' + EST + "/>"; }).join("") +
      '<rect x="20" y="64" width="40" height="52" fill="#DDEFF7"' + EST + '/><rect x="0" y="82" width="300" height="10" fill="#1E140D" opacity=".75"/>' +
      '<rect x="200" y="-14" width="80" height="18" rx="3" fill="' + T + '"/><text x="240" y="0" text-anchor="middle" font-family="Titular, Arial Black" font-size="14" fill="#F4C430">' + num + "</text>" +
      '<circle cx="62" cy="118" r="20" fill="#3A3A3A"' + EST + '/><circle cx="62" cy="118" r="8" fill="#B9C7CF"' + EST + '/><circle cx="240" cy="118" r="20" fill="#3A3A3A"' + EST + '/><circle cx="240" cy="118" r="8" fill="#B9C7CF"' + EST + "/>" +
      '<rect x="0" y="0" width="300" height="118" rx="14" fill="url(#pt-tinta)" opacity=".08"/></g>';
    s += '<rect x="20" y="170" width="6" height="164" fill="#5C5C66"' + EST + '/><path d="M23 170 C40 150 70 150 80 160" stroke="' + T + '" stroke-width="5" fill="none"/><ellipse cx="80" cy="164" rx="12" ry="6" fill="#FFF3B0"' + EST + "/>";
    return s;
  };

  E.plaza = function (h, az) {
    var s = cielo(h, "plaza") + sol(420, h.solY, h) + nube(600, 40, 0.8) + nube(60, 70, 0.6);
    // catedral al fondo
    s += '<g><rect x="520" y="140" width="220" height="170" fill="#E6CE9E"' + EST + "/>" +
      '<rect x="520" y="70" width="50" height="240" fill="#E6CE9E"' + EST + '/><rect x="690" y="70" width="50" height="240" fill="#E6CE9E"' + EST + "/>" +
      '<path d="M516 70 L545 30 L574 70Z M686 70 L715 30 L744 70Z M580 140 L630 100 L680 140Z" fill="#6B7B8A"' + EST + "/>" +
      '<path d="M610 310 V250 C610 230 650 230 650 250 V310" fill="#6B4226"' + EST + '/><circle cx="630" cy="190" r="18" fill="#7FB3D5"' + EST + "/>" +
      '<rect x="690" y="70" width="50" height="240" fill="url(#pt-tinta)" opacity=".12"/></g>';
    s += suelo(310, "#D9C9A3", false);
    for (var i = 0; i < 10; i++) s += '<path d="M' + (i * 90 - 20) + " 460 L" + (i * 60 + 100) + ' 310" stroke="#B9A57A" stroke-width="3"/>';
    s += '<path d="M-10 360 H810" stroke="#B9A57A" stroke-width="3"/>';
    // kiosco (glorieta)
    var kx = az.entero(200, 280);
    s += '<rect x="' + (kx - 90) + '" y="300" width="180" height="22" fill="#FFF8E6"' + EST + "/>";
    [-80, -40, 0, 40, 80].forEach(function (d) { s += '<rect x="' + (kx + d - 4) + '" y="210" width="8" height="90" fill="#FFF8E6"' + EST + "/>"; });
    s += '<path d="M' + (kx - 100) + " 214 L" + kx + " 150 L" + (kx + 100) + ' 214Z" fill="#4F8A3C"' + EST + '/><path d="M' + kx + " 150 V134" + '" stroke="' + T + '" stroke-width="4"/><circle cx="' + kx + '" cy="130" r="6" fill="#F4C430"' + EST + "/>";
    s += '<path d="M' + (kx - 84) + " 250 H" + (kx + 84) + '" stroke="' + T + '" stroke-width="3"/>' + [-70, -50, -30, -10, 10, 30, 50, 70].map(function (d) { return '<path d="M' + (kx + d) + " 250 V300" + '" stroke="' + T + '" stroke-width="2"/>'; }).join("");
    // palmeras chilenas
    s += palmera(60, 330, 210) + palmera(470, 320, 180);
    // bancas y palomas
    [[540, 360], [700, 380]].forEach(function (b) {
      s += '<rect x="' + b[0] + '" y="' + b[1] + '" width="100" height="10" fill="#4F8A3C"' + EST + '/><rect x="' + b[0] + '" y="' + (b[1] - 22) + '" width="100" height="10" fill="#4F8A3C"' + EST + '/><path d="M' + (b[0] + 10) + " " + (b[1] + 10) + " v20 M" + (b[0] + 90) + " " + (b[1] + 10) + ' v20" stroke="' + T + '" stroke-width="5"/>';
    });
    for (var p = 0; p < 4; p++) {
      var px = az.entero(320, 760), py = az.entero(400, 430);
      s += '<g transform="translate(' + px + " " + py + ')"><ellipse cx="0" cy="0" rx="12" ry="8" fill="#9AA3A8"' + EST + '/><circle cx="10" cy="-8" r="6" fill="#9AA3A8"' + EST + '/><path d="M15 -8 l5 2 l-5 2" fill="#E0A23A" stroke="' + T + '" stroke-width="1.4"/></g>';
    }
    return s;
  };

  E.cocina = function (h, az) {
    var pared = az.uno(["#F4E1A8", "#CFE3D4", "#F2C9A8", "#D8E4EE"]);
    var s = '<rect width="800" height="450" fill="' + pared + '"/>' + '<rect width="800" height="450" fill="url(#pt-blanco)" opacity=".4"/>';
    // ventana con vista a la cordillera
    s += '<g><rect x="470" y="50" width="240" height="170" fill="' + h.cielo[0] + '"' + EST + "/>" +
      '<path d="M470 190 L520 130 L560 160 L610 110 L660 170 L710 140 L710 220 L470 220Z" fill="#7B8FB0" stroke="' + T + '" stroke-width="2.4"/>' +
      '<path d="M600 122 L610 110 L622 124 L612 120Z" fill="#FFF"/>' +
      '<path d="M590 50 V220 M470 135 H710" stroke="' + T + '" stroke-width="7"/><path d="M590 50 V220 M470 135 H710" stroke="#FFF8E6" stroke-width="3"/>' +
      '<path d="M456 40 C500 70 520 140 500 230 L456 230Z M724 40 C680 70 660 140 680 230 L724 230Z" fill="#C8312B"' + EST + '/><path d="M456 40 C500 70 520 140 500 230 L456 230Z M724 40 C680 70 660 140 680 230 L724 230Z" fill="url(#pt-blanco)" opacity=".5"/></g>';
    // repisa con frascos
    s += '<rect x="60" y="120" width="260" height="12" fill="#8C6A4A"' + EST + "/>";
    ["#E0A23A", "#C8312B", "#4F8A3C", "#F4C430", "#7A4E9C"].forEach(function (c, i) {
      s += '<rect x="' + (74 + i * 48) + '" y="80" width="32" height="40" rx="5" fill="' + c + '"' + EST + '/><rect x="' + (72 + i * 48) + '" y="72" width="36" height="10" fill="#FFF8E6"' + EST + "/>";
    });
    // calendario
    s += '<g transform="translate(350 70) rotate(3)"><rect x="0" y="0" width="70" height="90" fill="#FFF8E6"' + EST + '/><rect x="0" y="0" width="70" height="22" fill="#C8312B"' + EST + '/><text x="35" y="16" text-anchor="middle" font-family="Rotulo, Impact" font-size="12" fill="#FFF8E6">' + az.uno(["SEPTIEMBRE", "MARZO", "JULIO", "DICIEMBRE"]) + '</text><text x="35" y="66" text-anchor="middle" font-family="Titular, Arial Black" font-size="30" fill="' + T + '">' + az.entero(1, 28) + "</text></g>";
    // mesa con mantel a cuadros
    s += '<rect x="-10" y="290" width="820" height="170" fill="#8C6A4A"' + EST + "/>";
    s += '<path d="M40 290 L760 290 L790 400 L10 400Z" fill="url(#mantel)"' + EST + "/>";
    // tetera, sopaipillas, pan amasado
    s += '<g transform="translate(180 270)"><path d="M30 0 C48 -6 52 -22 58 -28" stroke="' + T + '" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M30 0 C48 -6 52 -22 58 -28" stroke="#9AA3A8" stroke-width="3" fill="none"/>' +
      '<path d="M-34 -10 C-36 -50 34 -50 34 -10 C36 12 20 22 0 22 C-20 22 -36 12 -34 -10Z" fill="#9AA3A8"' + EST + '/><path d="M-14 -44 C-14 -56 14 -56 14 -44" stroke="' + T + '" stroke-width="3" fill="none"/>' +
      '<path d="M-20 -26 q4 -12 16 -16" stroke="#FFF" stroke-width="4" fill="none" opacity=".7"/><path d="M60 -40 q6 -10 0 -20 q-6 -10 0 -20" stroke="#FFF" stroke-width="3" fill="none" opacity=".8"/></g>';
    s += '<g transform="translate(400 300)"><ellipse cx="0" cy="0" rx="80" ry="20" fill="#FFF8E6"' + EST + "/>" +
      [[-40, -10], [0, -14], [40, -10], [-20, -24], [20, -24]].map(function (p) {
        return '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="22" ry="11" fill="#E0A23A"' + EST + '/><circle cx="' + (p[0] - 6) + '" cy="' + (p[1] - 2) + '" r="1.8" fill="' + T + '"/><circle cx="' + (p[0] + 5) + '" cy="' + (p[1] + 1) + '" r="1.8" fill="' + T + '"/>';
      }).join("") + "</g>";
    s += '<g transform="translate(610 300)"><path d="M-60 -4 H60 L48 26 H-48Z" fill="#C99A3A"' + EST + '/>' +
      '<ellipse cx="-24" cy="-10" rx="26" ry="14" fill="#E9C46A"' + EST + '/><ellipse cx="22" cy="-12" rx="26" ry="14" fill="#E9C46A"' + EST + '/><path d="M-34 -14 h18 M12 -16 h18" stroke="' + T + '" stroke-width="2"/></g>';
    s += '<rect x="-10" y="400" width="820" height="60" fill="url(#pt-tinta)" opacity=".15"/>';
    return s;
  };

  E.liceo = function (h, az) {
    var s = cielo(h, "liceo") + sol(700, h.solY, h) + nube(80, 40, 0.8) + nube(360, 30, 0.6);
    // fachada
    s += '<rect x="120" y="110" width="560" height="220" fill="#E9C46A"' + EST + "/>";
    s += '<rect x="120" y="96" width="560" height="22" fill="#3B2A86"' + EST + "/>";
    for (var f = 0; f < 2; f++) for (var c = 0; c < 7; c++) {
      if (f === 1 && (c === 3)) continue;
      s += '<rect x="' + (142 + c * 76) + '" y="' + (136 + f * 96) + '" width="48" height="56" fill="#7FB3D5"' + EST + '/><path d="M' + (166 + c * 76) + " " + (136 + f * 96) + " v56 M" + (142 + c * 76) + " " + (164 + f * 96) + " h48" + '" stroke="' + T + '" stroke-width="2.4"/>';
    }
    s += '<path d="M370 330 V250 C370 226 430 226 430 250 V330" fill="#6B4226"' + EST + "/>";
    s += '<rect x="300" y="56" width="200" height="44" rx="6" fill="#3B2A86"' + EST + '/><text x="400" y="78" text-anchor="middle" font-family="Rotulo, Impact" font-size="15" fill="#F4C430">LICEO</text><text x="400" y="94" text-anchor="middle" font-family="Rotulo, Impact" font-size="13" fill="#FFF8E6" letter-spacing="1">MANUEL BULNES</text>';
    s += '<rect x="580" y="110" width="100" height="220" fill="url(#pt-tinta)" opacity=".12"/>';
    // bandera chilena
    s += '<rect x="58" y="60" width="6" height="280" fill="#9AA3A8"' + EST + "/>";
    s += '<g class="bandera"><path d="M64 66 C90 60 120 74 150 66 L150 126 C120 134 90 120 64 126Z" fill="#C8312B"' + EST + "/>" +
      '<path d="M64 66 C90 60 120 74 150 66 L150 96 C120 104 90 90 64 96Z" fill="#FFFDF5"' + EST + "/>" +
      '<path d="M64 66 C74 64 84 66 94 68 L94 96 C84 94 74 94 64 96Z" fill="#2F6690"' + EST + "/>" +
      '<path d="M79 74 L81.5 80 L88 80 L83 84 L85 90 L79 86 L73 90 L75 84 L70 80 L76.5 80Z" fill="#FFFDF5"/></g>';
    s += suelo(330, "#C9B458", true);
    s += arbol(740, 336, 40, "#5E9A45");
    // rayuela en el patio
    s += '<g stroke="#FFF8E6" stroke-width="3" fill="none" opacity=".9">' + [0, 1, 2, 3].map(function (i) { return '<rect x="' + (190 + i * 42) + '" y="380" width="42" height="36"/>'; }).join("") + "</g>";
    return s;
  };

  E.caleta = function (h, az) {
    var s = cielo(h, "caleta") + sol(600, h.solY, h) + nube(120, 50, 0.8) + gaviota(380, 80) + gaviota(420, 60, 0.7);
    s += '<path d="M-10 240 C100 220 200 230 300 236 L300 250 L-10 250Z" fill="#7B8FB0"' + EST + "/>";
    s += '<rect x="-10" y="244" width="820" height="120" fill="#2F6690"' + EST + "/>";
    for (var w = 0; w < 7; w++) s += '<path d="M' + (w * 120) + " " + (270 + (w % 3) * 22) + " q15 -10 30 0 q15 10 30 0" + '" stroke="#FFF8E6" stroke-width="3" fill="none" opacity=".75"/>';
    s += '<path d="M-10 350 C200 330 600 340 810 350 L810 460 L-10 460Z" fill="#E6CE9E"' + EST + '/><path d="M-10 350 C200 330 600 340 810 350 L810 460 L-10 460Z" fill="url(#pt-fino)" opacity=".18"/>';
    // botes de colores
    var cols = az.mezclar(["#F4C430", "#C8312B", "#4F8A3C", "#FFF8E6", "#7A4E9C"]);
    [[90, 300, 1], [330, 290, 0.8], [600, 372, 1.1]].forEach(function (b, i) {
      s += '<g transform="translate(' + b[0] + " " + b[1] + ") scale(" + b[2] + ')"><path d="M-70 0 H70 L52 30 H-56Z" fill="' + cols[i] + '"' + EST + '/><path d="M-66 8 H66" stroke="#2F6690" stroke-width="5"/><text x="0" y="24" text-anchor="middle" font-family="Rotulo, Impact" font-size="12" fill="' + T + '">' + az.uno(["LA JUANITA", "DON PEIRO", "EL CHOLITO", "MARÍA JOSÉ", "SAN PEDRO"]) + "</text></g>";
    });
    // pelícano sobre poste
    s += '<rect x="700" y="270" width="12" height="100" fill="#8C6A4A"' + EST + "/>";
    s += '<g transform="translate(706 262)"><ellipse cx="0" cy="-6" rx="20" ry="14" fill="#9AA3A8"' + EST + '/><circle cx="10" cy="-26" r="9" fill="#FFF8E6"' + EST + '/><path d="M16 -26 L48 -18 L18 -14 C22 -10 20 -6 14 -12Z" fill="#E0A23A"' + EST + '/><circle cx="12" cy="-28" r="1.8" fill="' + T + '"/></g>';
    // redes y boyas
    s += '<path d="M180 420 C220 400 260 440 300 410" stroke="' + T + '" stroke-width="3" fill="none"/><path d="M190 400 L290 430 M200 430 L280 400" stroke="' + T + '" stroke-width="1.6" opacity=".6"/>';
    s += '<circle cx="320" cy="412" r="10" fill="#E07A4F"' + EST + '/><circle cx="160" cy="420" r="10" fill="#F4C430"' + EST + "/>";
    return s;
  };


  /* ---------- Escenarios agregados en la Fase 3 ---------- */
  function letrero(x, y, w, h, texto, fondo, letra, tam) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="5" fill="' + (fondo || "#3B2A86") + '"' + EST + "/>" +
      '<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + (tam || 16) * 0.36) + '" text-anchor="middle" font-family="Rotulo, Impact" font-size="' + (tam || 16) + '" fill="' + (letra || "#F4C430") + '" letter-spacing="1">' + texto + "</text>";
  }

  E.cancha = function (h, az) {
    var s = cielo(h, "cancha") + sol(690, h.solY, h) + nube(120, 40, 0.7);
    s += '<path d="M-10 230 L90 170 L180 210 L300 150 L420 220 L540 160 L660 210 L810 170 L810 260 L-10 260Z" fill="#7B8FB0"' + EST + "/>";
    // graderías
    s += '<rect x="-10" y="210" width="820" height="60" fill="#B9C7CF"' + EST + "/>";
    for (var y = 222; y < 270; y += 14) s += '<path d="M-10 ' + y + ' H810" stroke="' + T + '" stroke-width="2"/>';
    var cols = ["#C8312B", "#F4C430", "#2F6690", "#FFF8E6", "#4F8A3C"];
    for (var i = 0; i < 40; i++) s += '<circle cx="' + (10 + i * 20 + az.entero(-4, 4)) + '" cy="' + (216 + (i % 3) * 14) + '" r="5" fill="' + az.uno(cols) + '" stroke="' + T + '" stroke-width="1.5"/>';
    s += '<rect x="-10" y="268" width="820" height="200" fill="#6FAF4A"' + EST + "/>";
    for (var k = 0; k < 9; k++) s += '<rect x="' + (k * 100 - 10) + '" y="268" width="50" height="200" fill="#5E9A3E" opacity=".6"/>';
    s += '<g stroke="#FFF8E6" stroke-width="5" fill="none"><path d="M400 268 V460"/><ellipse cx="400" cy="360" rx="80" ry="34"/><path d="M-10 300 H810"/></g>';
    // arco
    s += '<g transform="translate(' + az.uno([40, 610]) + ' 248)"><rect x="0" y="0" width="150" height="70" fill="url(#rayado)" opacity=".45"/><path d="M0 70 V0 H150 V70" fill="none" stroke="#FFF8E6" stroke-width="9"/><path d="M0 70 V0 H150 V70" fill="none" stroke="' + T + '" stroke-width="2.5"/></g>';
    s += '<g transform="translate(290 186)"><rect x="0" y="0" width="220" height="34" rx="4" fill="' + T + '"/><text x="110" y="24" text-anchor="middle" font-family="Titular, Arial Black" font-size="18" fill="#F4C430">LOCAL ' + az.entero(0, 3) + " · " + az.entero(0, 3) + " VISITA</text></g>";
    return s;
  };

  E.almacen = function (h, az) {
    var s = '<rect width="800" height="450" fill="#F2D9A8"/><rect width="800" height="450" fill="url(#pt-blanco)" opacity=".35"/>';
    s += letrero(250, 20, 300, 46, "ALMACÉN LA MARI", "#C2552D", "#FFF8E6", 22);
    // estantes
    for (var f = 0; f < 3; f++) {
      var y = 100 + f * 70;
      s += '<rect x="30" y="' + y + '" width="740" height="10" fill="#8C5A34"' + EST + "/>";
      for (var i = 0; i < 16; i++) {
        var c = az.uno(["#C8312B", "#F4C430", "#2F6690", "#4F8A3C", "#E07A4F", "#7A4E9C", "#FFF8E6"]);
        var al = az.entero(30, 54), an = az.entero(26, 36), x = 40 + i * 46;
        s += '<rect x="' + x + '" y="' + (y - al) + '" width="' + an + '" height="' + al + '" rx="4" fill="' + c + '"' + EST + '/><rect x="' + (x + 4) + '" y="' + (y - al + 10) + '" width="' + (an - 8) + '" height="10" fill="#FFF8E6" opacity=".8"/>';
      }
    }
    // mostrador y balanza
    s += '<rect x="-10" y="300" width="820" height="160" fill="#A6703F"' + EST + '/><rect x="-10" y="300" width="820" height="22" fill="#C99A5B"' + EST + "/>";
    s += '<g transform="translate(600 250)"><rect x="0" y="40" width="90" height="14" fill="#9AA3A8"' + EST + '/><rect x="38" y="10" width="14" height="32" fill="#9AA3A8"' + EST + '/><ellipse cx="45" cy="8" rx="44" ry="9" fill="#C9D1D6"' + EST + "/></g>";
    s += '<g transform="translate(120 262)"><path d="M0 40 L10 0 H60 L70 40Z" fill="#E9C46A"' + EST + '/><ellipse cx="20" cy="2" rx="12" ry="6" fill="#E0A23A"' + EST + '/><ellipse cx="46" cy="2" rx="12" ry="6" fill="#E0A23A"' + EST + "/></g>";
    s += '<rect x="-10" y="322" width="820" height="138" fill="url(#rayado)" opacity=".1"/>';
    return s;
  };

  E.estacion = function (h, az) {
    var s = cielo(h, "estacion") + sol(120, h.solY, h) + nube(520, 40, 0.8);
    // edificio de la estación
    s += '<rect x="420" y="90" width="380" height="210" fill="#E6CE9E"' + EST + '/><path d="M410 90 L610 40 L810 90Z" fill="#8C3A2A"' + EST + "/>";
    for (var i = 0; i < 4; i++) s += '<path d="M' + (450 + i * 86) + ' 300 V200 C' + (450 + i * 86) + " 170 " + (500 + i * 86) + " 170 " + (500 + i * 86) + ' 200 V300" fill="#7FB3D5"' + EST + "/>";
    s += letrero(500, 100, 220, 36, "ESTACIÓN CENTRAL", "#1F3F66", "#FFF8E6", 17);
    s += '<g transform="translate(330 70)"><rect x="-4" y="40" width="8" height="200" fill="#5C5C66"' + EST + '/><circle cx="0" cy="40" r="34" fill="#FFF8E6"' + EST + '/><path d="M0 40 V18 M0 40 L16 48" stroke="' + T + '" stroke-width="4" stroke-linecap="round"/></g>';
    // andén y vías
    s += '<rect x="-10" y="300" width="820" height="40" fill="#B9A57A"' + EST + '/><path d="M-10 312 H810" stroke="#F4C430" stroke-width="5" stroke-dasharray="30 14"/>';
    s += '<rect x="-10" y="340" width="820" height="120" fill="#6E6E68"' + EST + '/><path d="M-10 380 H810 M-10 420 H810" stroke="#9AA3A8" stroke-width="6"/>';
    for (var x = 0; x < 820; x += 40) s += '<rect x="' + x + '" y="372" width="14" height="56" fill="#8C5A34" stroke="' + T + '" stroke-width="2"/>';
    // vagón
    var col = az.uno(["#C8312B", "#2F6690", "#4F8A3C"]);
    s += '<g transform="translate(' + az.entero(-140, -60) + ' 216)"><rect x="0" y="0" width="360" height="150" rx="18" fill="' + col + '"' + EST + "/>" +
      [30, 110, 190, 270].map(function (wx) { return '<rect x="' + wx + '" y="24" width="60" height="50" rx="6" fill="#DDEFF7"' + EST + "/>"; }).join("") +
      '<rect x="0" y="90" width="360" height="10" fill="#F4C430"/><circle cx="70" cy="150" r="20" fill="#3A3A3A"' + EST + '/><circle cx="290" cy="150" r="20" fill="#3A3A3A"' + EST + "/></g>";
    return s;
  };

  E.fonda = function (h, az) {
    var hh = HORAS.atardecer;
    var s = cielo(h, "fonda") + sol(660, h.solY, h);
    s += '<rect x="-10" y="300" width="820" height="160" fill="#C9A66B"' + EST + '/><rect x="-10" y="300" width="820" height="160" fill="url(#pt-fino)" opacity=".15"/>';
    // ramada
    s += '<rect x="40" y="110" width="14" height="200" fill="#8C5A34"' + EST + '/><rect x="746" y="110" width="14" height="200" fill="#8C5A34"' + EST + '/><rect x="390" y="110" width="14" height="200" fill="#8C5A34"' + EST + "/>";
    s += '<path d="M20 120 C200 90 600 90 780 120 L780 140 C600 112 200 112 20 140Z" fill="#7A9A3A"' + EST + "/>";
    for (var i = 0; i < 26; i++) s += '<path d="M' + (30 + i * 29) + " " + (112 - (i % 2) * 8) + " q8 -26 16 0" + '" fill="#5E8A2E" stroke="' + T + '" stroke-width="2"/>';
    // banderines tricolor
    s += '<path d="M54 150 Q230 190 400 150 Q570 190 750 150" fill="none" stroke="' + T + '" stroke-width="2.5"/>';
    for (var b = 0; b < 22; b++) {
      var t = b / 21, x = 54 + t * 696, yy = 150 + Math.sin(t * Math.PI * 2 % Math.PI) * 30;
      yy = 150 + (t < 0.5 ? Math.sin(t * 2 * Math.PI) : Math.sin((t - 0.5) * 2 * Math.PI)) * 34;
      s += '<path d="M' + (x - 10).toFixed(0) + " " + yy.toFixed(0) + " l10 22 l10 -22z" + '" fill="' + ["#C8312B", "#FFF8E6", "#2F6690"][b % 3] + '" stroke="' + T + '" stroke-width="1.8"/>';
    }
    s += letrero(300, 40, 200, 40, "FONDA LA PATRIA", "#C8312B", "#FFF8E6", 18);
    // mesas con empanadas
    s += '<rect x="80" y="280" width="200" height="16" fill="#8C5A34"' + EST + '/><path d="M100 296 V340 M260 296 V340" stroke="' + T + '" stroke-width="6"/>';
    s += '<path d="M110 280 C112 266 150 266 152 280Z M160 280 C162 266 200 266 202 280Z" fill="#E0A23A"' + EST + "/>";
    s += '<g transform="translate(560 230)"><rect x="0" y="0" width="140" height="80" fill="#B9472A"' + EST + '/><text x="70" y="34" text-anchor="middle" font-family="Rotulo, Impact" font-size="16" fill="#FFF8E6">EMPANADAS</text><text x="70" y="60" text-anchor="middle" font-family="Titular, Arial Black" font-size="18" fill="#F4C430">$2.500</text></g>';
    return s;
  };

  E.taller = function (h, az) {
    var s = '<rect width="800" height="450" fill="#C9C2B0"/><rect width="800" height="450" fill="url(#pt-fino)" opacity=".12"/>';
    s += letrero(240, 18, 320, 44, "TALLER MECÁNICO DON NELSON", "#1F3F66", "#F4C430", 17);
    // panel de herramientas
    s += '<rect x="40" y="90" width="300" height="160" fill="#8C5A34"' + EST + "/>";
    for (var i = 0; i < 7; i++) {
      var x = 60 + i * 40;
      s += '<path d="M' + x + " 110 V" + (170 + (i % 3) * 20) + '" stroke="' + T + '" stroke-width="8" stroke-linecap="round"/><path d="M' + x + " 110 V" + (170 + (i % 3) * 20) + '" stroke="#9AA3A8" stroke-width="4" stroke-linecap="round"/>';
      s += '<circle cx="' + x + '" cy="' + (176 + (i % 3) * 20) + '" r="8" fill="none" stroke="' + T + '" stroke-width="4"/>';
    }
    // neumáticos
    [[420, 240], [470, 250], [445, 210]].forEach(function (n) { s += '<circle cx="' + n[0] + '" cy="' + n[1] + '" r="30" fill="#3A3A3A"' + EST + '/><circle cx="' + n[0] + '" cy="' + n[1] + '" r="12" fill="#9AA3A8"' + EST + "/>"; });
    s += '<rect x="-10" y="290" width="820" height="170" fill="#8A8A84"' + EST + '/><path d="M-10 290 H810" stroke="#F4C430" stroke-width="6" stroke-dasharray="40 20"/>';
    s += '<ellipse cx="640" cy="360" rx="70" ry="14" fill="' + T + '" opacity=".35"/>';
    // auto levantado
    var c = az.uno(["#C8312B", "#2F6690", "#F4C430", "#4F8A3C"]);
    s += '<g transform="translate(540 180)"><path d="M0 70 L20 30 C30 10 50 6 80 6 L150 6 C180 6 200 20 210 40 L250 50 C262 52 266 60 266 70 L266 90 L0 90Z" fill="' + c + '"' + EST + '/><path d="M40 34 L56 14 H120 V34Z M130 34 V14 H160 C176 14 188 22 196 34Z" fill="#DDEFF7"' + EST + '/><circle cx="60" cy="92" r="24" fill="#3A3A3A"' + EST + '/><circle cx="210" cy="92" r="24" fill="#3A3A3A"' + EST + '/><rect x="40" y="116" width="10" height="60" fill="#5C5C66"' + EST + '/><rect x="210" y="116" width="10" height="60" fill="#5C5C66"' + EST + "/></g>";
    return s;
  };

  E.mercado = function (h, az) {
    var s = '<rect width="800" height="450" fill="#DDE6E2"/>';
    // estructura metálica
    s += '<path d="M0 130 Q400 -40 800 130" fill="#BFD3CF"' + EST + "/>";
    for (var i = 0; i < 9; i++) s += '<path d="M' + (i * 100) + " 130 Q" + (i * 100 + 50) + " 40 " + (i * 100 + 100) + ' 130" fill="none" stroke="#3E7C8C" stroke-width="5"/>';
    s += '<rect x="-10" y="126" width="820" height="12" fill="#3E7C8C"' + EST + "/>";
    s += letrero(270, 150, 260, 40, "MERCADO CENTRAL", "#3E7C8C", "#FFF8E6", 20);
    // puestos
    var puestos = [["PESCADOS", "#2F6690"], ["MARISCOS", "#C8312B"], ["VERDURAS", "#4F8A3C"]];
    puestos.forEach(function (p, j) {
      var x = 20 + j * 265;
      s += '<rect x="' + x + '" y="210" width="240" height="30" fill="' + p[1] + '"' + EST + '/><text x="' + (x + 120) + '" y="232" text-anchor="middle" font-family="Rotulo, Impact" font-size="17" fill="#FFF8E6">' + p[0] + "</text>";
      s += '<rect x="' + x + '" y="290" width="240" height="40" fill="#FFF8E6"' + EST + "/>";
      for (var k = 0; k < 5; k++) {
        if (j === 0) s += '<path d="M' + (x + 14 + k * 46) + " 290 q16 -14 32 0 q-16 14 -32 0z M" + (x + 46 + k * 46) + " 290 l8 -6 v12z" + '" fill="#9AA3A8" stroke="' + T + '" stroke-width="2"/>';
        else if (j === 1) s += '<ellipse cx="' + (x + 26 + k * 46) + '" cy="286" rx="16" ry="8" fill="#3E2A4A" stroke="' + T + '" stroke-width="2"/>';
        else s += '<circle cx="' + (x + 26 + k * 46) + '" cy="282" r="12" fill="' + az.uno(["#C8312B", "#7AA23A", "#F4C430"]) + '" stroke="' + T + '" stroke-width="2"/>';
      }
    });
    s += '<rect x="-10" y="330" width="820" height="130" fill="#B9C7CF"' + EST + "/>";
    for (var t = 0; t < 12; t++) s += '<path d="M' + (t * 70) + " 330 V460 M-10 " + (360 + (t % 4) * 30) + " H810" + '" stroke="#9AA3A8" stroke-width="2"/>';
    return s;
  };

  E.sala = function (h, az) {
    var s = '<rect width="800" height="450" fill="#E9DFC4"/><rect width="800" height="450" fill="url(#pt-blanco)" opacity=".3"/>';
    s += '<rect x="170" y="50" width="460" height="190" fill="#2E5A44"' + EST + '/><rect x="160" y="238" width="480" height="10" fill="#8C5A34"' + EST + "/>";
    s += '<text x="400" y="110" text-anchor="middle" font-family="Globo, Comic Sans MS" font-weight="700" font-size="26" fill="#FFF8E6">' + az.uno(["Lenguaje: los refranes", "Hoy: prueba de lectura", "Tarea: dichos chilenos", "Refrán del día"]) + "</text>";
    s += '<path d="M220 150 H560 M220 190 H480" stroke="#FFF8E6" stroke-width="3" opacity=".7"/>';
    s += '<g transform="translate(720 70)"><circle r="30" fill="#FFF8E6"' + EST + '/><path d="M0 0 V-18 M0 0 L14 8" stroke="' + T + '" stroke-width="4" stroke-linecap="round"/></g>';
    s += '<rect x="20" y="60" width="110" height="150" fill="#9FD3EC"' + EST + '/><path d="M75 60 V210 M20 135 H130" stroke="' + T + '" stroke-width="4"/>';
    s += '<rect x="-10" y="300" width="820" height="160" fill="#B98552"' + EST + '/><rect x="-10" y="300" width="820" height="160" fill="url(#rayado)" opacity=".1"/>';
    for (var i = 0; i < 4; i++) s += '<rect x="' + (30 + i * 200) + '" y="300" width="140" height="18" fill="#C99A5B"' + EST + '/><path d="M' + (50 + i * 200) + " 318 V360 M" + (150 + i * 200) + ' 318 V360" stroke="' + T + '" stroke-width="5"/>';
    return s;
  };

  var LISTA = [
    { clave: "feria", nombre: "La feria libre" },
    { clave: "cerro", nombre: "Los cerros del puerto" },
    { clave: "campo", nombre: "El campo" },
    { clave: "paradero", nombre: "El paradero" },
    { clave: "plaza", nombre: "La plaza de armas" },
    { clave: "cocina", nombre: "La cocina de la casa" },
    { clave: "liceo", nombre: "El liceo" },
    { clave: "caleta", nombre: "La caleta" },
    { clave: "cancha", nombre: "La cancha de fútbol" },
    { clave: "almacen", nombre: "El almacén del barrio" },
    { clave: "estacion", nombre: "La estación de trenes" },
    { clave: "fonda", nombre: "La fonda" },
    { clave: "taller", nombre: "El taller mecánico" },
    { clave: "mercado", nombre: "El mercado" },
    { clave: "sala", nombre: "La sala de clases" }
  ];

  DDH.Escenarios = {
    lista: LISTA,
    horas: Object.keys(HORAS),
    svg: function (clave, op) {
      op = op || {};
      var az = op.azar || new DDH.Azar(DDH.nuevaSemilla());
      var h = HORAS[op.hora || "manana"] || HORAS.manana;
      var f = E[clave] || E.feria;
      var tinte = h.tinte ? '<rect width="800" height="450" fill="' + h.tinte + '" opacity=".14" style="mix-blend-mode:multiply"/>' : "";
      return '<svg class="escenario" viewBox="0 0 800 450" preserveAspectRatio="' + (op.ajuste || "xMidYMax slice") + '" aria-hidden="true">' +
        '<g filter="url(#trazo-fondo)">' + f(h, az) + "</g>" + tinte + "</svg>";
    }
  };
})();
;

/* ===== js/arte/mesa.js ===== */
/* =========================================================
   Del dicho al hecho · arte/mesa.js
   Reversos ilustrados de tarjetas (cultura popular chilena)
   y objetos decorativos para las mesas de madera.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var T = "#1E140D";
  var E = ' stroke="' + T + '" stroke-width="3" stroke-linejoin="round"';

  function marco(fondo, patron, emblema, nombre) {
    return '<svg class="reverso-svg" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<rect width="100" height="140" fill="' + fondo + '"/>' + patron +
      '<rect x="6" y="6" width="88" height="128" rx="7" fill="none" stroke="#FFF8E6" stroke-width="2.5" stroke-dasharray="5 3"/>' +
      '<circle cx="50" cy="62" r="31" fill="#FFF8E6" stroke="' + T + '" stroke-width="3"/>' +
      '<g filter="url(#trazo1)">' + emblema + "</g>" +
      '<rect x="14" y="106" width="72" height="17" rx="3" fill="#FFF8E6" stroke="' + T + '" stroke-width="2"/>' +
      '<text x="50" y="118.5" text-anchor="middle" font-family="Rotulo, Impact, sans-serif" font-size="9.5" letter-spacing=".6" fill="' + T + '"' + (nombre.length > 10 ? ' textLength="64" lengthAdjust="spacingAndGlyphs"' : "") + ">" + nombre + "</text></svg>";
  }
  function rayas(color, ang) {
    var s = '<g opacity=".35" transform="rotate(' + (ang || 35) + ' 50 70)">';
    for (var i = -80; i < 180; i += 12) s += '<rect x="' + i + '" y="-60" width="5" height="260" fill="' + color + '"/>';
    return s + "</g>";
  }
  function puntos(color) {
    var s = '<g opacity=".4">';
    for (var y = 6; y < 140; y += 11) for (var x = (y % 22 ? 6 : 11); x < 100; x += 11) s += '<circle cx="' + x + '" cy="' + y + '" r="2.2" fill="' + color + '"/>';
    return s + "</g>";
  }
  function rombos(color) {
    var s = '<g opacity=".35">';
    for (var y = 0; y < 150; y += 18) for (var x = (y % 36 ? 9 : 0); x < 110; x += 18) s += '<path d="M' + x + " " + (y - 7) + " l7 7 l-7 7 l-7 -7z" + '" fill="' + color + '"/>';
    return s + "</g>";
  }

  var EMBLEMAS = {
    volantin: '<path d="M50 36 L70 58 L50 84 L30 58 Z" fill="#C8312B"' + E + '/><path d="M50 36 L50 84 M30 58 L70 58" stroke="' + T + '" stroke-width="2"/><path d="M50 36 L70 58 L50 58Z" fill="#F4C430"/><path d="M30 58 L50 84 L50 58Z" fill="#2F6690"/>' +
      '<path d="M50 84 C46 90 54 92 50 98" stroke="' + T + '" stroke-width="2" fill="none"/><path d="M47 90 l6 -2 M47 95 l6 -2" stroke="#C8312B" stroke-width="3"/>',
    trompo: '<path d="M50 88 L38 60 C38 48 62 48 62 60 Z" fill="#C2552D"' + E + '/><path d="M40 56 C46 60 54 60 60 56 M39 62 C46 66 54 66 61 62" stroke="#F4C430" stroke-width="3" fill="none"/><rect x="47" y="40" width="6" height="10" rx="2" fill="#8C5A34"' + E + '/><path d="M50 88 L50 94" stroke="' + T + '" stroke-width="3"/><path d="M24 70 q6 -4 10 0 M66 70 q6 -4 10 0" stroke="' + T + '" stroke-width="2" fill="none"/>',
    copihue: '<path d="M50 36 C48 40 51 42 50 46" fill="none" stroke="#3E6B2E" stroke-width="3"/><path d="M51 40 C58 36 64 39 66 44 C60 46 55 44 51 40Z" fill="#4F8A3C"' + E + '/><path d="M50 45 C40 46 36 58 35 72 C34 78 40 82 42 79 C44 83 48 84 50 80 C52 84 56 83 58 79 C60 82 66 78 65 72 C64 58 60 46 50 45Z" fill="#C8312B"' + E + '/><path d="M42 54 C40 60 39 66 39 72" stroke="#FFF8E6" stroke-width="2.4" fill="none" opacity=".7"/>',
    emboque: '<path d="M44 54 C44 46 56 46 56 54 L54 64 L46 64 Z" fill="#E9C46A"' + E + '/><rect x="47" y="64" width="6" height="26" rx="2" fill="#8C5A34"' + E + '/><path d="M53 70 C66 72 72 60 66 48" stroke="' + T + '" stroke-width="1.6" fill="none"/><circle cx="66" cy="44" r="6" fill="#C8312B"' + E + "/>",
    chupalla: '<ellipse cx="50" cy="72" rx="28" ry="7" fill="url(#paja)"' + E + '/><path d="M34 72 C34 60 36 50 40 46 C46 44 54 44 60 46 C64 50 66 60 66 72 Z" fill="url(#paja)"' + E + '/><path d="M34 64 C44 68 56 68 66 64 L66 70 C56 74 44 74 34 70Z" fill="#C8312B"/><path d="M34 67 C44 71 56 71 66 67" stroke="#2F6690" stroke-width="1.6" fill="none"/>',
    greda: '<path d="M42 40 H58 L56 48 C66 52 70 62 68 72 C66 82 58 88 50 88 C42 88 34 82 32 72 C30 62 34 52 44 48 Z" fill="#B9472A"' + E + '/><path d="M36 62 C44 66 56 66 64 62" stroke="#F4C430" stroke-width="2.5" fill="none"/><path d="M40 72 l4 4 l4 -4 l4 4 l4 -4 l4 4" stroke="#FFF8E6" stroke-width="2" fill="none"/>',
    empanada: '<path d="M24 70 C26 50 74 50 76 70 Z" fill="#E0A23A"' + E + '/><path d="M26 70 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0" fill="#D98A22"' + E + '/><path d="M36 58 q14 -8 28 0" stroke="#FFF3B0" stroke-width="3" fill="none" opacity=".7"/><path d="M50 40 q4 -4 0 -8 M58 42 q4 -4 0 -8" stroke="#9AA3A8" stroke-width="2" fill="none"/>',
    cueca: '<path d="M34 44 C46 40 60 48 66 44 C70 56 64 70 68 82 C58 86 44 80 34 84 C38 70 30 56 34 44Z" fill="#FFFDF5"' + E + '/><path d="M40 52 C48 50 56 54 60 52 M40 62 C48 60 56 64 60 62 M40 72 C48 70 56 74 60 72" stroke="#C9D1D6" stroke-width="2" fill="none"/><path d="M66 44 l6 -6" stroke="' + T + '" stroke-width="2"/>'
  };
  var REVERSOS = [
    { clave: "volantin", nombre: "VOLANTÍN", fondo: "#2F6690", patron: rayas("#7FB3D5") },
    { clave: "trompo", nombre: "TROMPO", fondo: "#C8312B", patron: puntos("#F4C430") },
    { clave: "copihue", nombre: "COPIHUE", fondo: "#4F8A3C", patron: rombos("#8DBF5A") },
    { clave: "emboque", nombre: "EMBOQUE", fondo: "#D99A2B", patron: rayas("#FFF3B0", -35) },
    { clave: "chupalla", nombre: "CHUPALLA", fondo: "#C2552D", patron: rombos("#E9C46A") },
    { clave: "greda", nombre: "GREDA DE POMAIRE", fondo: "#7A4E9C", patron: puntos("#E98A7A") },
    { clave: "empanada", nombre: "EMPANADA", fondo: "#E9C46A", patron: rayas("#C2552D", 60) },
    { clave: "cueca", nombre: "PAÑUELO CUEQUERO", fondo: "#1F3F66", patron: puntos("#FFF8E6") }
  ];
  REVERSOS.forEach(function (r) { r.svg = marco(r.fondo, r.patron, EMBLEMAS[r.clave], r.nombre); });

  /* ---------- Mesas de madera ---------- */
  var MESAS = [
    { clave: "roble", nombre: "Mesa de roble" },
    { clave: "rauli", nombre: "Mesa de raulí" },
    { clave: "nogal", nombre: "Mesa de nogal" },
    { clave: "pintada", nombre: "Mesa pintada de cocina" },
    { clave: "camino", nombre: "Mesa con camino de chamanto" }
  ];

  /* ---------- Objetos decorativos sobre la mesa ---------- */
  var OBJETOS = {
    taza: '<svg viewBox="0 0 70 60"><g filter="url(#trazo1)"><ellipse cx="34" cy="50" rx="30" ry="8" fill="#FFF8E6"' + E + '/><path d="M14 18 H54 L50 46 C48 50 20 50 18 46 Z" fill="#2F6690"' + E + '/><path d="M54 24 C66 24 66 40 52 40" fill="none"' + E + '/><ellipse cx="34" cy="18" rx="20" ry="5" fill="#8C5A34"' + E + '/><path d="M28 10 q4 -5 0 -10 M38 10 q4 -5 0 -10" stroke="#FFF" stroke-width="2.5" fill="none" opacity=".8"/></g></svg>',
    sopaipillas: '<svg viewBox="0 0 80 50"><g filter="url(#trazo1)"><ellipse cx="40" cy="34" rx="36" ry="12" fill="#FFF8E6"' + E + '/><ellipse cx="30" cy="28" rx="16" ry="8" fill="#E0A23A"' + E + '/><ellipse cx="50" cy="26" rx="16" ry="8" fill="#D99A2B"' + E + '/><circle cx="26" cy="27" r="1.6" fill="' + T + '"/><circle cx="54" cy="25" r="1.6" fill="' + T + '"/></g></svg>',
    trompo: '<svg viewBox="0 0 50 60"><g filter="url(#trazo1)"><path d="M25 56 L12 26 C12 12 38 12 38 26 Z" fill="#C2552D"' + E + '/><path d="M14 22 C20 26 30 26 36 22" stroke="#F4C430" stroke-width="3" fill="none"/><rect x="22" y="4" width="6" height="10" rx="2" fill="#8C5A34"' + E + "/></g></svg>",
    cuaderno: '<svg viewBox="0 0 80 60"><g filter="url(#trazo1)" transform="rotate(-8 40 30)"><rect x="8" y="6" width="60" height="46" rx="3" fill="#FFF8E6"' + E + '/><path d="M16 18 H60 M16 26 H60 M16 34 H52 M16 42 H58" stroke="#7FB3D5" stroke-width="1.6"/><path d="M14 6 V52" stroke="#C8312B" stroke-width="1.6"/><path d="M62 50 L78 22 L82 25 L66 53 Z" fill="#F4C430"' + E + "/></g></svg>",
    canela: '<svg viewBox="0 0 60 60"><g filter="url(#trazo1)"><path d="M10 40 C10 24 50 24 50 40 L46 52 H14 Z" fill="#9AA3A8"' + E + '/><path d="M18 36 C26 32 36 32 44 36" stroke="#FFF" stroke-width="2" fill="none" opacity=".7"/><circle cx="24" cy="30" r="5" fill="#C8312B"' + E + '/><circle cx="36" cy="29" r="5" fill="#4F8A3C"' + E + "/></g></svg>",
    volantin: '<svg viewBox="0 0 60 70"><g filter="url(#trazo1)"><path d="M30 4 L50 28 L30 52 L10 28 Z" fill="#F4C430"' + E + '/><path d="M30 4 V52 M10 28 H50" stroke="' + T + '" stroke-width="2"/><path d="M30 4 L50 28 L30 28Z" fill="#C8312B"/><path d="M30 52 C24 58 36 62 30 68" stroke="' + T + '" stroke-width="2" fill="none"/></g></svg>'
  };

  DDH.Mesa = {
    reversos: REVERSOS,
    mesas: MESAS,
    objetos: OBJETOS,
    claveObjetos: Object.keys(OBJETOS)
  };
})();
;

/* ===== js/arte/utileria.js ===== */
/* =========================================================
   Del dicho al hecho · arte/utileria.js
   Objetos de utilería para las historietas (SVG 100×100).
   Cada objeto se ubica en la viñeta con % y puede animarse.
     DDH.Utileria.svg(nombre) -> cadena SVG
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var T = "#1E140D";
  var E = ' stroke="' + T + '" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"';

  var U = {
    billete: '<rect x="8" y="28" width="84" height="44" rx="4" fill="#8DBF5A"' + E + '/><circle cx="50" cy="50" r="13" fill="#E5F2D6"' + E + '/><text x="50" y="57" text-anchor="middle" font-family="Titular, Arial Black" font-size="18" fill="' + T + '">$</text><text x="20" y="44" font-family="Rotulo, Impact" font-size="12" fill="' + T + '">5.000</text>',
    monedas: '<ellipse cx="40" cy="70" rx="24" ry="9" fill="#E7AE22"' + E + '/><ellipse cx="40" cy="62" rx="24" ry="9" fill="#F4C430"' + E + '/><ellipse cx="66" cy="74" rx="20" ry="8" fill="#F4C430"' + E + '/><text x="40" y="67" text-anchor="middle" font-family="Titular" font-size="11" fill="' + T + '">$100</text>',
    moneda: '<circle cx="50" cy="50" r="26" fill="#F4C430"' + E + '/><text x="50" y="58" text-anchor="middle" font-family="Titular, Arial Black" font-size="20" fill="' + T + '">$</text>',
    golosinas: '<path d="M20 40 L80 40 L74 92 L26 92Z" fill="#FFF8E6"' + E + '/><path d="M30 40 C30 20 46 14 50 30 C54 14 70 20 70 40" fill="none"' + E + '/><rect x="26" y="20" width="18" height="30" rx="3" fill="#C8312B"' + E + ' transform="rotate(-14 35 35)"/><circle cx="62" cy="30" r="10" fill="#7A4E9C"' + E + '/><path d="M62 40 V58" stroke="' + T + '" stroke-width="3"/><rect x="34" y="60" width="32" height="14" rx="6" fill="#F4C430"' + E + "/>",
    celular: '<rect x="30" y="10" width="40" height="78" rx="8" fill="#3A3A3A"' + E + '/><rect x="35" y="18" width="30" height="56" rx="3" fill="#7FB3D5"/><path d="M40 30 h20 M40 40 h14 M40 50 h20" stroke="#FFF" stroke-width="3"/>',
    pelota: '<circle cx="50" cy="50" r="32" fill="#FFF8E6"' + E + '/><path d="M50 36 L63 45 L58 61 L42 61 L37 45Z" fill="' + T + '"/><path d="M50 36 V18 M63 45 L80 40 M58 61 L68 76 M42 61 L32 76 M37 45 L20 40" stroke="' + T + '" stroke-width="3"/>',
    reloj: '<circle cx="50" cy="52" r="34" fill="#FFF8E6"' + E + '/><path d="M50 52 V30 M50 52 L66 60" stroke="' + T + '" stroke-width="5" stroke-linecap="round"/><rect x="42" y="8" width="16" height="10" fill="#C8312B"' + E + "/>",
    relojOro: '<path d="M38 10 H62 V28 H38Z M38 74 H62 V92 H38Z" fill="#8C5A34"' + E + '/><circle cx="50" cy="51" r="24" fill="#F4C430"' + E + '/><circle cx="50" cy="51" r="16" fill="#FFF8E6"' + E + '/><path d="M50 51 V40 M50 51 L58 55" stroke="' + T + '" stroke-width="3"/><path d="M30 34 l-6 -6 M72 34 l6 -6 M30 70 l-6 6" stroke="#F4C430" stroke-width="3"/>',
    prueba: '<rect x="18" y="10" width="64" height="80" fill="#FFF8E6"' + E + '/><path d="M28 30 H72 M28 42 H72 M28 54 H60 M28 66 H70" stroke="#7FB3D5" stroke-width="3"/><circle cx="66" cy="24" r="12" fill="none" stroke="#C8312B" stroke-width="3.5"/><text x="66" y="29" text-anchor="middle" font-family="Titular" font-size="13" fill="#C8312B">2,0</text>',
    pruebaBien: '<rect x="18" y="10" width="64" height="80" fill="#FFF8E6"' + E + '/><path d="M28 30 H72 M28 42 H72 M28 54 H60 M28 66 H70" stroke="#7FB3D5" stroke-width="3"/><circle cx="66" cy="24" r="12" fill="none" stroke="#2F6690" stroke-width="3.5"/><text x="66" y="29" text-anchor="middle" font-family="Titular" font-size="13" fill="#2F6690">7,0</text>',
    maqueta: '<path d="M14 62 L50 44 L86 62 L50 80Z" fill="#8DBF5A"' + E + '/><path d="M34 58 V34 L50 26 L66 34 V58 L50 66Z" fill="#E9C46A"' + E + '/><path d="M34 34 L50 42 L66 34 M50 42 V66" stroke="' + T + '" stroke-width="3" fill="none"/><path d="M30 30 L50 14 L70 30 L50 40Z" fill="#C8312B"' + E + "/>",
    maquetaRota: '<path d="M10 76 L46 62 L90 76 L54 92Z" fill="#8DBF5A"' + E + '/><path d="M24 70 L30 52 L46 56 L40 74Z" fill="#E9C46A"' + E + '/><path d="M58 76 L70 60 L84 66 L74 82Z" fill="#E9C46A"' + E + '/><path d="M40 36 L58 30 L66 44 L48 50Z" fill="#C8312B"' + E + '/><path d="M20 30 l8 8 M78 30 l-6 10 M50 14 v10" stroke="' + T + '" stroke-width="3"/>',
    sopaipilla: '<ellipse cx="50" cy="60" rx="40" ry="14" fill="#FFF8E6"' + E + '/><ellipse cx="40" cy="52" rx="20" ry="11" fill="#E0A23A"' + E + '/><ellipse cx="62" cy="50" rx="20" ry="11" fill="#D99A2B"' + E + '/><circle cx="36" cy="51" r="2" fill="' + T + '"/><circle cx="66" cy="48" r="2" fill="' + T + '"/>',
    empanada: '<path d="M10 66 C14 30 86 30 90 66Z" fill="#E0A23A"' + E + '/><path d="M12 66 q5 8 10 0 q5 8 10 0 q5 8 10 0 q5 8 10 0 q5 8 10 0 q5 8 10 0 q5 8 10 0 q5 8 10 0" fill="#D98A22"' + E + '/><path d="M44 26 q6 -8 0 -16 M58 28 q6 -8 0 -16" stroke="#9AA3A8" stroke-width="3" fill="none"/>',
    parrilla: '<path d="M10 54 H90 L82 72 H18Z" fill="#5C5C66"' + E + '/><path d="M22 72 L16 96 M78 72 L84 96" stroke="' + T + '" stroke-width="5"/><path d="M14 54 H86" stroke="' + T + '" stroke-width="3"/><rect x="22" y="40" width="26" height="14" rx="6" fill="#8C3A2A"' + E + '/><rect x="54" y="38" width="22" height="16" rx="6" fill="#9A4A2A"' + E + '/><path d="M30 34 q6 -10 0 -20 M60 32 q6 -10 0 -20" stroke="#9AA3A8" stroke-width="4" fill="none"/>',
    humo: '<path d="M30 80 C10 70 20 50 36 54 C34 34 60 30 64 46 C80 38 94 56 80 66 C92 80 70 92 58 82 C50 94 32 92 30 80Z" fill="#6E6E68" opacity=".85"' + E + "/>",
    autoPanne: '<path d="M6 66 L16 44 C22 34 32 30 46 30 L68 30 C80 30 88 38 92 48 L96 66Z" fill="#C8312B"' + E + '/><path d="M26 46 L34 36 H54 V46Z M60 46 V36 H70 C78 36 82 40 86 46Z" fill="#DDEFF7"' + E + '/><circle cx="28" cy="70" r="11" fill="#3A3A3A"' + E + '/><circle cx="78" cy="70" r="11" fill="#3A3A3A"' + E + '/><path d="M86 30 C80 18 92 14 90 4 M70 26 C66 16 76 10 72 2" stroke="#6E6E68" stroke-width="6" fill="none" stroke-linecap="round"/>',
    llave: '<path d="M20 84 L60 44" stroke="' + T + '" stroke-width="14" stroke-linecap="round"/><path d="M20 84 L60 44" stroke="#9AA3A8" stroke-width="8" stroke-linecap="round"/><path d="M56 30 C56 18 70 10 82 16 L70 28 L74 36 L82 32 L88 20 C96 32 86 48 72 46 Z" fill="#9AA3A8"' + E + "/>",
    paraguas: '<path d="M10 50 C10 20 90 20 90 50 C80 44 70 44 63 50 C56 44 44 44 37 50 C30 44 20 44 10 50Z" fill="#7A4E9C"' + E + '/><path d="M50 50 V84 C50 92 40 92 40 84" fill="none" stroke="' + T + '" stroke-width="4"/>',
    lluvia: '<path d="M18 46 C8 46 8 28 22 28 C22 14 42 10 48 22 C54 10 76 12 76 28 C90 26 94 46 80 46Z" fill="#9AA3A8"' + E + '/><path d="M26 56 l-6 14 M44 56 l-6 14 M62 56 l-6 14 M80 56 l-6 14 M34 76 l-6 14 M54 76 l-6 14 M72 76 l-6 14" stroke="#2F6690" stroke-width="4" stroke-linecap="round"/>',
    sol: '<circle cx="50" cy="50" r="22" fill="#F4C430"' + E + '/><path d="M50 14 V4 M50 96 V86 M14 50 H4 M96 50 H86 M24 24 L17 17 M76 24 L83 17 M24 76 L17 83 M76 76 L83 83" stroke="' + T + '" stroke-width="4" stroke-linecap="round"/>',
    guitarra: '<path d="M62 12 L74 4 L84 14 L76 26Z" fill="#8C5A34"' + E + '/><path d="M70 22 L48 48" stroke="#8C5A34" stroke-width="8"/><path d="M48 48 C56 58 50 72 40 70 C40 84 22 92 14 82 C6 72 14 56 26 58 C26 46 40 40 48 48Z" fill="#D99A2B"' + E + '/><circle cx="30" cy="70" r="6" fill="' + T + '"/>',
    trofeo: '<path d="M30 14 H70 V40 C70 54 60 62 50 62 C40 62 30 54 30 40Z" fill="#F4C430"' + E + '/><path d="M30 22 C16 22 16 42 32 44 M70 22 C84 22 84 42 68 44" fill="none"' + E + '/><rect x="44" y="62" width="12" height="14" fill="#F4C430"' + E + '/><rect x="32" y="76" width="36" height="12" fill="#8C5A34"' + E + "/>",
    diploma: '<rect x="12" y="22" width="76" height="56" rx="4" fill="#FFF8E6"' + E + '/><path d="M24 38 H76 M24 50 H76 M24 62 H56" stroke="#9AA3A8" stroke-width="3"/><circle cx="70" cy="66" r="9" fill="#C8312B"' + E + '/><path d="M66 74 L62 88 L70 82 L76 88 L74 74" fill="#C8312B"' + E + "/>",
    cerrado: '<rect x="8" y="26" width="84" height="40" rx="5" fill="#C8312B"' + E + '/><text x="50" y="53" text-anchor="middle" font-family="Titular, Arial Black" font-size="17" fill="#FFF8E6">CERRADO</text><path d="M30 26 L50 8 L70 26" fill="none" stroke="' + T + '" stroke-width="3"/>',
    pescado: '<path d="M14 50 C30 28 62 28 78 50 C62 72 30 72 14 50Z" fill="#7FB3D5"' + E + '/><path d="M78 50 L94 36 V64Z" fill="#7FB3D5"' + E + '/><circle cx="30" cy="46" r="4" fill="' + T + '"/><path d="M44 40 q6 10 0 20 M56 40 q6 10 0 20" stroke="' + T + '" stroke-width="2.5" fill="none"/>',
    corazon: '<path d="M50 86 C20 64 8 46 16 30 C24 16 42 16 50 32 C58 16 76 16 84 30 C92 46 80 64 50 86Z" fill="#C8312B"' + E + "/>",
    pregunta: '<text x="50" y="80" text-anchor="middle" font-family="Titular, Arial Black" font-size="80" fill="#F4C430" stroke="' + T + '" stroke-width="4" paint-order="stroke">?</text>',
    exclamacion: '<text x="50" y="82" text-anchor="middle" font-family="Titular, Arial Black" font-size="84" fill="#C8312B" stroke="' + T + '" stroke-width="4" paint-order="stroke">!</text>',
    estrellas: '<path d="M30 10 L35 24 L50 25 L38 34 L42 48 L30 40 L18 48 L22 34 L10 25 L25 24Z M72 40 L76 50 L86 51 L78 57 L81 67 L72 61 L63 67 L66 57 L58 51 L68 50Z" fill="#F4C430"' + E + "/>",
    silbato: '<path d="M20 44 H62 C76 44 84 52 84 62 C84 74 74 80 62 80 C50 80 44 72 44 62 H20Z" fill="#9AA3A8"' + E + '/><path d="M20 44 V62" stroke="' + T + '" stroke-width="3"/><path d="M70 30 l6 -10 M84 36 l10 -6" stroke="' + T + '" stroke-width="3"/>',
    tarjetaRoja: '<rect x="30" y="14" width="40" height="60" rx="4" fill="#C8312B"' + E + ' transform="rotate(10 50 44)"/>',
    helado: '<path d="M36 50 L50 92 L64 50Z" fill="#E0A23A"' + E + '/><circle cx="50" cy="40" r="18" fill="#E98A7A"' + E + '/><circle cx="44" cy="24" r="12" fill="#FFF8E6"' + E + "/>",
    maleta: '<rect x="14" y="34" width="72" height="52" rx="8" fill="#8C5A34"' + E + '/><path d="M38 34 V22 H62 V34" fill="none"' + E + '/><path d="M14 52 H86" stroke="#F4C430" stroke-width="4"/>',
    mapa: '<path d="M10 22 L36 14 L64 22 L90 14 V78 L64 86 L36 78 L10 86Z" fill="#FFF3C4"' + E + '/><path d="M36 14 V78 M64 22 V86" stroke="' + T + '" stroke-width="2.5"/><path d="M20 60 C30 40 50 64 58 44 C64 30 74 50 80 36" stroke="#C8312B" stroke-width="3" stroke-dasharray="5 4" fill="none"/>',
    cuaderno: '<rect x="18" y="12" width="64" height="78" rx="3" fill="#2F6690"' + E + '/><rect x="26" y="24" width="48" height="20" fill="#FFF8E6"' + E + "/>",
    bocina: '<path d="M14 40 H34 L70 18 V82 L34 60 H14Z" fill="#F4C430"' + E + '/><path d="M78 36 C86 44 86 56 78 64 M86 28 C98 42 98 58 86 72" stroke="' + T + '" stroke-width="4" fill="none" stroke-linecap="round"/>',
    sabana: '<path d="M8 40 H92 V70 C80 76 70 64 58 72 C46 80 34 66 22 74 C14 78 10 74 8 70Z" fill="#FFF8E6"' + E + '/><path d="M20 40 V70 M40 40 V72 M60 40 V70 M80 40 V70" stroke="#7FB3D5" stroke-width="3"/>',
    pie: '<path d="M30 30 C30 18 44 16 46 28 L50 64 C52 78 40 86 30 80 C20 74 26 60 30 52Z" fill="#F2BE96"' + E + '/><circle cx="34" cy="22" r="4" fill="#F2BE96"' + E + "/>",
    mosca: '<ellipse cx="50" cy="56" rx="14" ry="18" fill="#3A3A3A"' + E + '/><ellipse cx="34" cy="36" rx="14" ry="9" fill="#DDEFF7"' + E + ' transform="rotate(-30 34 36)"/><ellipse cx="66" cy="36" rx="14" ry="9" fill="#DDEFF7"' + E + ' transform="rotate(30 66 36)"/><circle cx="44" cy="44" r="4" fill="#C8312B"/><circle cx="56" cy="44" r="4" fill="#C8312B"/>',
    choros: '<ellipse cx="34" cy="60" rx="20" ry="10" fill="#3E2A4A"' + E + ' transform="rotate(-20 34 60)"/><ellipse cx="62" cy="54" rx="20" ry="10" fill="#3E2A4A"' + E + ' transform="rotate(15 62 54)"/><path d="M18 80 H82 L76 92 H24Z" fill="#C99A3A"' + E + "/>",
    rayo: '<path d="M56 6 L22 54 H46 L36 94 L78 40 H54Z" fill="#F4C430"' + E + "/>",
    flechaPerdido: '<path d="M20 50 C20 20 80 20 80 50 C80 70 56 74 50 60" fill="none" stroke="' + T + '" stroke-width="5"/><path d="M42 52 L50 64 L60 54" fill="none" stroke="' + T + '" stroke-width="5"/>',
    torta: '<rect x="18" y="48" width="64" height="34" rx="4" fill="#E98A7A"' + E + '/><path d="M18 58 H82" stroke="#FFF8E6" stroke-width="6"/><rect x="46" y="28" width="8" height="20" fill="#7FB3D5"' + E + '/><path d="M50 26 q-6 -8 0 -16 q6 8 0 16" fill="#F4C430"' + E + "/>",
    regalo: '<rect x="18" y="40" width="64" height="48" fill="#2F6690"' + E + '/><rect x="14" y="30" width="72" height="14" fill="#2F6690"' + E + '/><path d="M50 30 V88" stroke="#F4C430" stroke-width="8"/><path d="M50 30 C40 14 26 20 34 30 M50 30 C60 14 74 20 66 30" fill="none" stroke="#F4C430" stroke-width="5"/>',
    letreroVenta: '<rect x="10" y="24" width="80" height="42" rx="4" fill="#FFF8E6"' + E + '/><text x="50" y="44" text-anchor="middle" font-family="Titular, Arial Black" font-size="13" fill="#C8312B">¡OFERTA!</text><text x="50" y="60" text-anchor="middle" font-family="Rotulo, Impact" font-size="12" fill="' + T + '">ORO PURO</text><path d="M50 66 V90" stroke="' + T + '" stroke-width="4"/>',
    gotas: '<path d="M30 20 C24 34 22 40 26 46 C30 52 38 50 40 44 C42 38 36 30 30 20Z M66 40 C60 54 58 60 62 66 C66 72 74 70 76 64 C78 58 72 50 66 40Z" fill="#7FB3D5"' + E + "/>",
    libro: '<path d="M10 24 C24 18 40 20 50 28 C60 20 76 18 90 24 V80 C76 74 60 76 50 84 C40 76 24 74 10 80Z" fill="#FFF8E6"' + E + '/><path d="M50 28 V84" stroke="' + T + '" stroke-width="3"/><path d="M18 36 C28 33 36 34 44 38 M18 48 C28 45 36 46 44 50 M56 38 C64 34 72 33 82 36 M56 50 C64 46 72 45 82 48" stroke="#9AA3A8" stroke-width="2.5" fill="none"/><path d="M8 80 C24 74 40 76 50 86 C60 76 76 74 92 80 V86 C76 80 60 82 50 92 C40 82 24 80 8 86Z" fill="#C2552D"' + E + "/>",
    carta: '<rect x="12" y="26" width="76" height="50" rx="3" fill="#FFF8E6"' + E + '/><path d="M12 28 L50 56 L88 28" fill="none"' + E + '/><circle cx="50" cy="58" r="7" fill="#C8312B"' + E + "/>",
    gato: '<path d="M26 92 C18 70 24 48 40 44 L60 44 C76 48 82 70 74 92Z" fill="#E7AE22"' + E + '/><path d="M30 46 C26 30 28 16 34 10 L44 24 L56 24 L66 10 C72 16 74 30 70 46 C64 54 36 54 30 46Z" fill="#E7AE22"' + E + '/><circle cx="41" cy="36" r="3.5" fill="' + T + '"/><circle cx="59" cy="36" r="3.5" fill="' + T + '"/><path d="M47 42 L53 42 L50 46Z" fill="#C8312B"/><path d="M30 40 L18 38 M30 44 L18 46 M70 40 L82 38 M70 44 L82 46" stroke="' + T + '" stroke-width="2"/><path d="M74 84 C90 80 94 64 86 58" fill="none" stroke="' + T + '" stroke-width="7" stroke-linecap="round"/><path d="M74 84 C90 80 94 64 86 58" fill="none" stroke="#E7AE22" stroke-width="3.5" stroke-linecap="round"/>',
    perro: '<path d="M22 90 C18 72 24 56 38 54 L64 54 C78 56 84 72 80 90Z" fill="#C99A6A"' + E + '/><path d="M28 50 C24 32 34 18 50 18 C66 18 76 32 72 50 C66 60 34 60 28 50Z" fill="#C99A6A"' + E + '/><path d="M30 24 C18 26 14 44 22 52 C28 46 30 36 32 28Z M70 24 C82 26 86 44 78 52 C72 46 70 36 68 28Z" fill="#8C5A34"' + E + '/><circle cx="42" cy="36" r="3.5" fill="' + T + '"/><circle cx="58" cy="36" r="3.5" fill="' + T + '"/><ellipse cx="50" cy="46" rx="6" ry="4" fill="' + T + '"/><path d="M50 50 C50 56 44 58 42 56 M50 50 C50 56 56 58 58 56" fill="none" stroke="' + T + '" stroke-width="2.5"/>',
    taza: '<path d="M22 38 H72 L68 82 C66 88 28 88 26 82Z" fill="#FFF8E6"' + E + '/><path d="M72 46 C88 46 88 70 70 70" fill="none"' + E + '/><path d="M22 52 H72" stroke="#C8312B" stroke-width="5"/><path d="M40 30 q6 -8 0 -16 M54 30 q6 -8 0 -16" stroke="#9AA3A8" stroke-width="3" fill="none" stroke-linecap="round"/>',
    pan: '<path d="M12 62 C10 40 30 30 50 30 C70 30 90 40 88 62 C88 72 76 76 50 76 C24 76 12 72 12 62Z" fill="#E0A23A"' + E + '/><path d="M30 40 C34 48 34 56 30 64 M50 34 C54 44 54 56 50 68 M70 40 C66 48 66 56 70 64" stroke="#B8741E" stroke-width="4" fill="none" stroke-linecap="round"/>',
    bicicleta: '<circle cx="24" cy="66" r="16" fill="none"' + E + '/><circle cx="76" cy="66" r="16" fill="none"' + E + '/><path d="M24 66 L42 40 L66 40 L76 66 M42 40 L54 66 L66 40 M54 66 L24 66" fill="none" stroke="#C8312B" stroke-width="5" stroke-linejoin="round"/><path d="M38 34 H50 M64 40 L62 28 L72 26" stroke="' + T + '" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="54" cy="66" r="4" fill="' + T + '"/>',
    flor: '<path d="M50 54 V92" stroke="#4F8A3C" stroke-width="5"/><path d="M50 76 C38 66 28 70 26 76 C34 82 44 80 50 76Z" fill="#8DBF5A"' + E + '/><circle cx="50" cy="22" r="12" fill="#E98A7A"' + E + '/><circle cx="32" cy="36" r="12" fill="#E98A7A"' + E + '/><circle cx="68" cy="36" r="12" fill="#E98A7A"' + E + '/><circle cx="40" cy="54" r="12" fill="#E98A7A"' + E + '/><circle cx="60" cy="54" r="12" fill="#E98A7A"' + E + '/><circle cx="50" cy="40" r="10" fill="#F4C430"' + E + "/>",
    martillo: '<path d="M46 40 L54 40 L58 92 L42 92Z" fill="#8C5A34"' + E + '/><path d="M18 18 H70 C80 18 86 24 86 32 V36 H18Z" fill="#9AA3A8"' + E + '/><path d="M18 18 V36 C10 34 8 22 18 18Z" fill="#9AA3A8"' + E + "/>",
    escoba: '<path d="M58 6 L48 56" stroke="#8C5A34" stroke-width="7" stroke-linecap="round"/><path d="M34 54 H64 L74 92 H22Z" fill="#E9C46A"' + E + '/><path d="M32 66 L28 90 M42 66 L40 90 M52 66 L54 90 M62 66 L66 90" stroke="#B8862B" stroke-width="2.5"/><path d="M34 60 H66" stroke="#C8312B" stroke-width="5"/>',
    lapiz: '<path d="M20 86 L26 64 L72 18 L86 32 L40 78Z" fill="#F4C430"' + E + '/><path d="M20 86 L26 64 L40 78Z" fill="#F2BE96"' + E + '/><path d="M20 86 L23 76 L30 82Z" fill="' + T + '"/><path d="M66 24 L80 38" stroke="' + T + '" stroke-width="3"/><path d="M72 18 L86 32 L92 26 C94 22 82 10 78 12Z" fill="#E98A7A"' + E + "/>",
    vaso: '<path d="M28 18 H72 L64 88 H36Z" fill="#DDEFF7"' + E + '/><path d="M31 40 H69 L64 86 H36Z" fill="#7FB3D5"/><path d="M28 18 H72 L64 88 H36Z" fill="none"' + E + '/><path d="M38 28 V78" stroke="#FFF" stroke-width="3" opacity=".7"/>',
    zapato: '<path d="M10 70 C10 56 18 52 26 50 L34 34 C44 32 50 38 52 46 C64 50 82 54 88 64 C92 72 88 80 80 80 L14 80 C10 80 10 76 10 70Z" fill="#C8312B"' + E + '/><path d="M10 74 H90" stroke="#FFF8E6" stroke-width="6"/><path d="M38 44 L46 40 M40 50 L48 46" stroke="#FFF8E6" stroke-width="3"/>',
    calendario: '<rect x="14" y="20" width="72" height="68" rx="5" fill="#FFF8E6"' + E + '/><rect x="14" y="20" width="72" height="18" fill="#C8312B"' + E + '/><path d="M30 12 V28 M70 12 V28" stroke="' + T + '" stroke-width="5" stroke-linecap="round"/><path d="M24 50 H36 M44 50 H56 M64 50 H76 M24 64 H36 M44 64 H56 M64 64 H76 M24 78 H36" stroke="#9AA3A8" stroke-width="5" stroke-linecap="round"/><circle cx="70" cy="64" r="9" fill="none" stroke="#2F6690" stroke-width="3"/>',
    clavo: '<path d="M30 16 H70 V26 H30Z" fill="#9AA3A8"' + E + '/><path d="M44 26 H56 L52 84 L50 94 L48 84Z" fill="#C9D1D6"' + E + '/><path d="M20 30 L10 26 M80 30 L90 26 M24 40 L14 44 M76 40 L86 44" stroke="#F4C430" stroke-width="4" stroke-linecap="round"/>',
    cebolla: '<path d="M50 12 C48 22 44 26 44 30 M50 12 C52 22 56 26 56 30" stroke="#4F8A3C" stroke-width="4" fill="none"/><path d="M50 28 C24 32 16 54 22 72 C28 88 72 88 78 72 C84 54 76 32 50 28Z" fill="#E7C6D8"' + E + '/><path d="M50 30 C38 44 36 64 44 86 M50 30 C62 44 64 64 56 86" stroke="#B57AA0" stroke-width="2.5" fill="none"/><path d="M40 88 L38 94 M50 88 V95 M60 88 L62 94" stroke="' + T + '" stroke-width="2"/>',
    zzz: '<text x="20" y="70" font-family="Titular, Arial Black" font-size="34" fill="#7FB3D5" stroke="' + T + '" stroke-width="2.5" paint-order="stroke">Z</text><text x="50" y="46" font-family="Titular, Arial Black" font-size="26" fill="#7FB3D5" stroke="' + T + '" stroke-width="2.5" paint-order="stroke">z</text><text x="72" y="28" font-family="Titular, Arial Black" font-size="18" fill="#7FB3D5" stroke="' + T + '" stroke-width="2" paint-order="stroke">z</text>'
  };

  DDH.Utileria = {
    nombres: Object.keys(U),
    svg: function (n) {
      return '<svg viewBox="0 0 100 100" class="utileria" aria-hidden="true"><g filter="url(#trazo1)">' + (U[n] || U.pregunta) + "</g></svg>";
    }
  };
})();
;

/* ===== js/banco.js ===== */
/* =========================================================
   Del dicho al hecho · banco.js
   Carga el banco de contenidos (banco-*.json), lo convierte al
   formato que usan los motores de juego y, en cada partida,
   sortea los personajes de las historietas y reemplaza los
   marcadores {A}, {A:v} y {Q} por sus nombres.
   Si el juego se abre sin servidor (file://), usa la copia de
   respaldo assets/banco-respaldo.js.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var ARCHIVOS = ["refranes", "situaciones", "desafios", "dialogos"];
  var B = (DDH.Banco = { listo: false, fuente: null, crudo: null });

  /* ---------- Carga ---------- */
  function cargarJSON() {
    return Promise.all(ARCHIVOS.map(function (n) {
      return fetch("banco-" + n + ".json", { cache: "no-cache" }).then(function (r) {
        if (!r.ok) throw new Error(n + ": " + r.status);
        return r.json();
      });
    })).then(function (l) { var o = {}; ARCHIVOS.forEach(function (n, i) { o[n] = l[i]; }); return o; });
  }
  function cargarRespaldo() {
    return new Promise(function (resolve, reject) {
      if (window.DDH_BANCO_RESPALDO) return resolve(window.DDH_BANCO_RESPALDO);
      var s = document.createElement("script");
      s.src = "assets/banco-respaldo.js";
      s.onload = function () { window.DDH_BANCO_RESPALDO ? resolve(window.DDH_BANCO_RESPALDO) : reject(new Error("respaldo vacío")); };
      s.onerror = function () { reject(new Error("sin respaldo")); };
      document.head.appendChild(s);
    });
  }
  B.cargar = function () {
    var p = location.protocol === "file:" ? cargarRespaldo().then(function (d) { B.fuente = "respaldo"; return d; })
      : cargarJSON().then(function (d) { B.fuente = "json"; return d; }, function (err) {
        console.warn("No se pudo leer banco-*.json; se usa la copia de respaldo.", err);
        return cargarRespaldo().then(function (d) { B.fuente = "respaldo"; return d; });
      });
    return p.then(function (d) { B.usar(d); return B; });
  };

  /* ---------- Conversión al formato interno ---------- */
  function vin(v) {
    return { esc: v.escenario, cart: v.cartucho || "",
      actores: (v.personajes || []).map(function (a) { return { rol: a.rol, e: a.expresion, b: a.brazos, x: a.posicion, an: a.animacion || "" }; }),
      globos: (v.globos || []).map(function (g) { return { rol: g.rol, t: g.texto, tipo: g.tipo === "piensa" ? "p" : "" }; }),
      objetos: (v.utileria || []).map(function (o) { return { n: o.objeto, x: o.x, y: o.y, w: o.ancho, an: o.animacion || "" }; }),
      ono: v.onomatopeya || "" };
  }
  B.usar = function (d) {
    B.crudo = d;
    DDH.REFRANES = d.refranes.refranes.map(function (r) {
      return { id: r.id, texto: r.texto, significado: r.significado, dificultad: r.dificultad, origen: r.origen, grupo: r.grupo, familia: r.familia,
        pista: r.pista, explicacion: r.explicacion, ilustracion: r.ilustracion, mc: !!r.mc, fuente: r.fuente };
    });
    var idx = {};
    DDH.REFRANES.forEach(function (r) { idx[r.id] = r; });
    DDH.refranPorId = function (id) { return idx[id] || null; };
    B.situaciones = d.situaciones.situaciones;
    B.completar = d.desafios.completar;
    B.corregir = d.desafios.corregir;
    B.aplicar = d.desafios.aplicar;
    B.humor = d.dialogos.intervenciones;
    B.listas = { S: B.situaciones, A: B.completar, B: B.corregir, C: B.aplicar };
    // compatibilidad con los motores de las fases anteriores
    DDH.SITUACIONES = B.situaciones;
    DDH.DESAFIOS = { completar: B.completar, corregir: B.corregir, aplicar: B.aplicar };
    DDH.situacionPorId = function (id) { return B.item("S", id); };
    cache = {};
    B.listo = true;
  };

  /* ---------- Sorteo de personajes ---------- */
  var POOLS = {
    "joven-m": ["benja", "pato", "?m|El Tomi|nino", "?m|El Vicho|flaco", "?m|El Maikol|nino", "?m|El Feña|flaco"],
    "joven-f": ["cote", "?f|La Javi|flaco", "?f|La Ignacia|nino", "?f|La Antonia|flaco", "?f|La Cata|nino"],
    "adulto-m": ["lucho", "nelson", "?m|Don Washington|gordo", "?m|Don Hernán|medio"],
    "adulto-f": ["juanita", "chela", "mari", "?f|La Yoli|medio", "?f|Doña Gladys|gordo"],
    "mayor-m": ["tito", "?m|Don Segundo|flaco|mayor"],
    "mayor-f": ["rosa", "?f|Doña Norma|medio|mayor", "?f|Doña Eliana|flaco|mayor"],
    "profe-m": ["hugo"],
    "profe-f": ["ines"]
  };
  B.POOLS = POOLS;
  function nombreDe(ref) {
    if (ref.indexOf("|") !== -1) return ref.split("|")[1];
    var p = DDH.Personajes && DDH.Personajes.buscar(ref);
    if (p) return p.nombre;
    return ref.charAt(1) === "f" ? "La desconocida" : "El desconocido";
  }
  function formas(nombre) {
    var art = /^(El|La) /.test(nombre) ? nombre.charAt(0).toLowerCase() + nombre.slice(1) : nombre;
    var voc = nombre.replace(/^(El|La) /, "");
    return { art: art, voc: voc };
  }
  B.resolverReparto = function (reparto, az) {
    var res = {}, usados = {};
    Object.keys(reparto || {}).forEach(function (r) { var v = reparto[r]; if (!POOLS[v]) usados[v] = true; });
    Object.keys(reparto || {}).forEach(function (rol) {
      var v = reparto[rol];
      if (POOLS[v]) {
        var libres = POOLS[v].filter(function (x) { return !usados[x]; });
        var elegido = az.uno(libres.length ? libres : POOLS[v]);
        usados[elegido] = true;
        res[rol] = elegido;
      } else res[rol] = v;
    });
    return res;
  };
  /* Reemplaza {A}, {A:v} y {Q}, con mayúscula al comenzar una oración */
  function reemplazar(t, nombres) {
    if (typeof t !== "string" || t.indexOf("{") === -1) return t;
    var r = t.replace(/\{([A-Z])(?::(v))?\}/g, function (m, rol, v, pos, todo) {
      var n = nombres[rol]; if (!n) return m;
      var s = v ? n.voc : n.art;
      var antes = todo.slice(0, pos);
      if (!antes.trim() || /[.!?¡¿«…:]\s*$/.test(antes)) s = s.charAt(0).toUpperCase() + s.slice(1);
      return s;
    });
    // contracciones «a el» → «al» y «de el» → «del» (límite de palabra compatible con tildes)
    return r.replace(/(^|[\s¡¿«"(—])([Aa]) el /g, "$1$2l ").replace(/(^|[\s¡¿«"(—])([Dd])e el /g, "$1$2el ");
  }
  function profundo(o, nombres) {
    if (typeof o === "string") return reemplazar(o, nombres);
    if (Array.isArray(o)) return o.map(function (x) { return profundo(x, nombres); });
    if (o && typeof o === "object") { var c = {}; Object.keys(o).forEach(function (k) { c[k] = profundo(o[k], nombres); }); return c; }
    return o;
  }

  /* ---------- Ítems listos para jugar (una versión por partida) ---------- */
  var cache = {};
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  B.hash = hash;
  B.crudoPorId = function (tipo, id) {
    var l = B.listas[tipo] || [];
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  };
  B.item = function (tipo, id, semilla) {
    if (semilla === undefined) semilla = DDH.estado ? DDH.estado.semilla : 1;
    var k = tipo + id + ":" + semilla;
    if (cache[k]) return cache[k];
    var c = B.crudoPorId(tipo, id);
    if (!c) return null;
    var az = new DDH.Azar((hash(id) + semilla) >>> 0);
    var nombres = {}, it;
    if (tipo === "S" || tipo === "C") {
      var rep = B.resolverReparto(c.reparto, az);
      Object.keys(rep).forEach(function (r) { nombres[r] = formas(nombreDe(rep[r])); });
      var x = profundo(c, nombres);
      if (tipo === "S") {
        it = { id: c.id, nivel: c.dificultad, correcta: c.respuesta, distractores: c.alternativas.slice(), reparto: rep, pregunta: x.pregunta,
          vinetas: x.vinetas.map(vin), expl: { t: x.explicacion, p: c.comentario.pose, o: c.comentario.objetos.map(function (o) { return { n: o.objeto, x: o.x, y: o.y, w: o.ancho, an: o.animacion || "" }; }) }, pista: x.pista };
      } else {
        it = { id: c.id, nivel: c.dificultad, ref: c.respuesta, reparto: rep, quien: x.quien, problema: x.problema.map(vin), pregunta: x.pregunta,
          opciones: x.alternativas.map(function (o) { return { ref: o.refran, bueno: !!o.correcta, vinetas: o.vinetas.map(vin) }; }), pista: x.pista, expl: x.explicacion };
      }
    } else {
      var q = B.resolverReparto({ Q: c.quien }, az).Q;
      nombres.Q = formas(nombreDe(q));
      var y = profundo(c, nombres);
      if (tipo === "A") it = { id: c.id, nivel: c.dificultad, ref: c.refran, quien: q, inicio: c.inicio, final: c.final, finales: c.alternativas.finales.slice(), huecos: c.huecos.slice(), palabras: c.alternativas.palabras.slice(), segmentos: c.segmentos.slice(), pista: y.pista };
      else it = { id: c.id, nivel: c.dificultad, ref: c.refran, quien: q, esc: c.escenario, contexto: y.contexto, frase: c.frase.slice(), mal: c.mal, opciones: c.alternativas.slice(), aceptadas: c.aceptadas.slice(), variantes: Object.assign({}, c.variantes), pista: y.pista, nota: y.nota || "" };
    }
    it.explicacion = profundo(c.explicacion, nombres);
    cache[k] = it;
    return it;
  };
  B.desafio = function (tipo, id) { return B.item(tipo, id); };

  /* ---------- Humor de Don Peiro ---------- */
  var recientes = [];
  DDH.humor = function (momento, az) {
    var l = (B.humor || []).filter(function (h) { return h.momento === momento; });
    if (!l.length) return { texto: "", pose: "explicando" };
    var libres = l.filter(function (h) { return recientes.indexOf(h.id) === -1; });
    var h = (az || DDH.azar).uno(libres.length ? libres : l);
    recientes.push(h.id); if (recientes.length > 12) recientes.shift();
    var nombre = DDH.estado && DDH.estado.jugador ? (DDH.estado.jugador.nombres || "").split(" ")[0] : "amigo";
    return { id: h.id, texto: h.texto.replace(/\{nombre\}/g, nombre || "amigo"), pose: h.pose };
  };
})();
;

/* ===== js/plan.js ===== */
/* =========================================================
   Del dicho al hecho · plan.js
   Arma los 30 desafíos de cada partida con la misma
   distribución de dificultad (evaluaciones comparables):

     Etapa 1 · Pares          8  → rondas de 3 (fácil), 3 (media), 2 (difícil)
     Etapa 2 · Contexto       8  → rondas de 3, 3 y 2
     Etapa 3 · Desafíos      14  → R1: 2 completar + 1 corregir + 2 aplicar (fácil)
                                   R2: 1 completar + 2 corregir + 2 aplicar (media)
                                   R3: 1 completar + 1 corregir + 2 aplicar (difícil)

   · Ningún refrán se repite entre los 30 desafíos de una partida.
   · Se evitan los desafíos y refranes de la partida anterior.
   · Cada tablero de pares tiene tarjetas trampa (significados sin
     pareja) de otras familias de sentido.
   Es una función pura: DDH.Plan.crear(banco, semilla, previo).
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;

  var MATRIZ = {
    pares: [3, 3, 2],
    senuelos: [2, 2, 2],
    contexto: [3, 3, 2],
    desafios: [{ A: 2, B: 1, C: 2 }, { A: 1, B: 2, C: 2 }, { A: 1, B: 1, C: 2 }]
  };
  var MECANICAS = ["fragmento", "arrastrar", "ordenar", "opciones"];
  var VECINOS = [["compania", "soledad"], ["bien_mal", "animo"], ["calma", "constancia"], ["madrugar", "calma"], ["interes", "adular"], ["dignidad", "amor"], ["credulo", "engano"], ["suavizar", "engano"], ["perdido", "ignorancia"], ["impaciencia", "impulsivo"], ["provocar", "impulsivo"], ["ultimo", "salir_mal"], ["no_intervenir", "oficio"], ["oficio", "cada_uno"], ["no_intervenir", "cada_uno"], ["exagerar", "consuelo"], ["esfuerzo", "arriesgar"], ["herencia", "costumbre"], ["ultimo", "atraso"], ["practica", "experiencia"], ["fingir", "no_escuchar"], ["plantado", "atraso"], ["constancia", "esfuerzo"], ["acertar", "entender"]];
  function compatibles(a, b) {
    if (a.id === b.id || a.grupo === b.grupo || a.familia === b.familia) return false;
    return !VECINOS.some(function (v) { return v.indexOf(a.grupo) !== -1 && v.indexOf(b.grupo) !== -1; });
  }

  function crear(banco, semilla, previo) {
    var az = new DDH.Azar(semilla >>> 0);
    previo = previo || { items: [], refranes: [] };
    var refIdx = {};
    banco.refranes.forEach(function (r) { refIdx[r.id] = r; });

    // niveles de exigencia anti-repetición: 0 = evita ítems y refranes previos; 1 = solo ítems; 2 = nada
    for (var intento = 0; intento < 400; intento++) {
      var nivel = intento < 200 ? 0 : intento < 320 ? 1 : 2;
      var p = intentar(nivel);
      if (p) { p.intentos = intento + 1; p.relajado = nivel; return p; }
    }
    throw new Error("No se pudo armar el plan de la partida");

    function intentar(nivelRelajo) {
      var usados = {};       // refranes ya ocupados en la partida
      var items = [];
      function libreRef(id) { return !usados[id] && (nivelRelajo >= 1 || previo.refranes.indexOf(id) === -1); }
      function libreItem(id) { return nivelRelajo >= 2 || previo.items.indexOf(id) === -1; }
      function elegir(lista, n, nivel, campoRef) {
        var pool = az.mezclar(lista.filter(function (x) { return x.dificultad === nivel && libreItem(x.id) && libreRef(x[campoRef]); }));
        var out = [];
        for (var i = 0; i < pool.length && out.length < n; i++) {
          if (usados[pool[i][campoRef]]) continue;
          usados[pool[i][campoRef]] = true; out.push(pool[i]);
        }
        return out.length === n ? out : null;
      }

      // 1) Etapa 3 (los bancos con un ítem por refrán son los más escasos)
      var desafios = [];
      var mecs = az.mezclar(MECANICAS), mi = 0;
      for (var r = 0; r < 3; r++) {
        var ronda = [];
        var m = MATRIZ.desafios[r];
        var orden = [["C", banco.aplicar, "respuesta"], ["A", banco.completar, "refran"], ["B", banco.corregir, "refran"]];
        for (var k = 0; k < orden.length; k++) {
          var t = orden[k], sel = elegir(t[1], m[t[0]], r + 1, t[2]);
          if (!sel) return null;
          sel.forEach(function (x) { ronda.push({ tipo: t[0], id: x.id, refran: x[t[2]] }); items.push(x.id); });
        }
        ronda = az.mezclar(ronda);
        ronda.forEach(function (pl) { if (pl.tipo === "A") pl.mec = mecs[mi++ % 4]; });
        desafios.push(ronda);
      }

      // 2) Etapa 2 · contexto
      var contexto = [];
      for (r = 0; r < 3; r++) {
        var s = elegir(banco.situaciones, MATRIZ.contexto[r], r + 1, "respuesta");
        if (!s) return null;
        contexto.push({ ronda: r + 1, items: s.map(function (x) {
          items.push(x.id);
          var alts = az.varios(x.alternativas, 3);
          return { id: x.id, refran: x.respuesta, alternativas: az.mezclar([x.respuesta].concat(alts)) };
        }) });
      }

      // 3) Etapa 1 · pares (refranes compatibles entre sí) y tarjetas trampa
      var pares = [];
      for (r = 0; r < 3; r++) {
        var nP = MATRIZ.pares[r], nS = MATRIZ.senuelos[r];
        var cand = az.mezclar(banco.refranes.filter(function (x) { return x.dificultad === r + 1 && libreRef(x.id) && libreItem(x.id); }));
        var tablero = [];
        for (var i = 0; i < cand.length && tablero.length < nP; i++) {
          if (tablero.every(function (y) { return compatibles(y, cand[i]); })) tablero.push(cand[i]);
        }
        if (tablero.length < nP) return null;
        tablero.forEach(function (x) { usados[x.id] = true; items.push(x.id); });
        // señuelos: preferentemente del mismo nivel, no usados en la partida, de otras familias
        var candS = az.mezclar(banco.refranes.filter(function (x) { return !usados[x.id] && Math.abs(x.dificultad - (r + 1)) <= 1; }))
          .sort(function (a, b) { return Math.abs(a.dificultad - (r + 1)) - Math.abs(b.dificultad - (r + 1)); });
        var sen = [];
        for (i = 0; i < candS.length && sen.length < nS; i++) {
          var todos = tablero.concat(sen);
          if (todos.every(function (y) { return compatibles(y, candS[i]); })) sen.push(candS[i]);
        }
        if (sen.length < nS) return null;
        sen.forEach(function (x) { usados[x.id] = true; });
        pares.push({ ronda: r + 1, refranes: tablero.map(function (x) { return x.id; }), senuelos: sen.map(function (x) { return x.id; }) });
      }

      var refranes = [];
      pares.forEach(function (pp) { refranes = refranes.concat(pp.refranes); });
      contexto.forEach(function (c) { c.items.forEach(function (x) { refranes.push(x.refran); }); });
      desafios.forEach(function (d) { d.forEach(function (x) { refranes.push(x.refran); }); });
      return { version: 5, semilla: semilla >>> 0, pares: pares, contexto: contexto, desafios: desafios, items: items, refranes: refranes, total: refranes.length };
    }
  }

  /* Ítems evaluados por habilidad (denominadores fijos) */
  function itemsPorHabilidad(plan) {
    var h = { interpretacion: [], contexto: [], completacion: [], correccion: [], aplicacion: [] };
    plan.pares.forEach(function (p) { p.refranes.forEach(function (id) { h.interpretacion.push(id); }); });
    plan.contexto.forEach(function (c) { c.items.forEach(function (x) { h.contexto.push(x.id); }); });
    plan.desafios.forEach(function (d) { d.forEach(function (x) { h[{ A: "completacion", B: "correccion", C: "aplicacion" }[x.tipo]].push(x.id); }); });
    return h;
  }

  DDH.Plan = {
    MATRIZ: MATRIZ,
    crear: crear,
    compatibles: compatibles,
    itemsPorHabilidad: itemsPorHabilidad,
    cantidad: function (e, etapa, ronda) {
      var p = e.plan; if (!p) return 0;
      if (etapa === 1) return p.pares[ronda - 1].refranes.length;
      if (etapa === 2) return p.contexto[ronda - 1].items.length;
      return p.desafios[ronda - 1].length;
    },
    /* Banco mínimo que necesita el planificador */
    bancoActual: function () {
      var B = DDH.Banco;
      return { refranes: DDH.REFRANES, situaciones: B.situaciones, completar: B.completar, corregir: B.corregir, aplicar: B.aplicar };
    }
  };
})();
;

/* ===== js/puntaje.js ===== */
/* =========================================================
   Del dicho al hecho · puntaje.js
   Evaluación académica (función pura, sin interfaz):

   · Por desafío: acierto en el 1.er intento confirmado = 100 %,
     en el 2.º = 50 %, error después de ambos = 0 %.
   · Etapa 1: cada pareja conserva el resultado de sus dos primeros
     intentos confirmados; los posteriores solo completan el tablero.
   · Resolución asistida (Refranero abierto) = 0 % autónomo.
   · Pistas, tijeras, herradura, monedas, vidas, tiempo y premios
     NO influyen en la nota.
   · Ponderación: interpretación 30 %, contexto 30 %,
     completación 10 %, corrección 10 %, aplicación 20 %.
   · Escala 1,0–7,0 con 60 % de exigencia. Solo se redondean las
     notas (a un decimal).
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;

  var HABILIDADES = [
    { clave: "interpretacion", nombre: "Interpretación del lenguaje figurado", corto: "Interpretación", peso: 0.30, etapa: 1 },
    { clave: "contexto", nombre: "Comprensión contextual", corto: "Contexto", peso: 0.30, etapa: 2 },
    { clave: "completacion", nombre: "Completación de refranes", corto: "Completación", peso: 0.10, etapa: 3 },
    { clave: "correccion", nombre: "Corrección de refranes", corto: "Corrección", peso: 0.10, etapa: 3 },
    { clave: "aplicacion", nombre: "Aplicación de refranes", corto: "Aplicación", peso: 0.20, etapa: 3 }
  ];

  /* Puntaje de un desafío según el intento en que se acertó */
  function puntajeDesafio(acierto, asistido) {
    if (asistido) return 0;
    if (acierto === 1) return 1;
    if (acierto === 2) return 0.5;
    return 0;
  }
  /* Etapa 1: errores confirmados antes de encontrar la pareja */
  function puntajePareja(reg) {
    if (!reg || reg.asistido || !reg.encontrado) {
      // si no se encontró: con 0 errores aún no hay intentos (0), con ≥2 ya es 0
      return 0;
    }
    if (reg.errores === 0) return 1;
    if (reg.errores === 1) return 0.5;
    return 0;
  }
  /* Nota chilena con 60 % de exigencia */
  function nota(pct) {
    pct = Math.max(0, Math.min(100, pct));
    var n = pct <= 60 ? 1 + 3 * (pct / 60) : 4 + 3 * ((pct - 60) / 40);
    return Math.max(1, Math.min(7, n));
  }
  function redondear(n) { return Math.round(n * 10 + 1e-9) / 10; }
  function formatoNota(n) { return redondear(n).toFixed(1).replace(".", ","); }

  /* Resultado detallado de una partida.
     entrada: { plan, registro } (el estado de la partida sirve tal cual) */
  function calcular(e) {
    var plan = e.plan, reg = e.registro || {};
    var R1 = (reg.etapa1 || {}).pares || {}, R2 = (reg.etapa2 || {}).situaciones || {}, R3 = (reg.etapa3 || {}).desafios || {};
    var porHab = DDH.Plan.itemsPorHabilidad(plan);
    var detalle = [];
    var hab = HABILIDADES.map(function (h) {
      var ids = porHab[h.clave];
      var suma = 0, primero = 0, segundo = 0, fallidos = 0, asistidos = 0, pendientes = 0, errores = 0;
      ids.forEach(function (id) {
        var r, p, estado;
        if (h.clave === "interpretacion") {
          r = R1[id]; p = puntajePareja(r);
          estado = !r || (!r.encontrado && !r.asistido) ? (r && r.errores >= 2 ? "fallido" : "pendiente") : r.asistido ? "asistido" : r.errores === 0 ? "primero" : r.errores === 1 ? "segundo" : "fallido";
          errores += r ? r.errores : 0;
        } else {
          r = h.clave === "contexto" ? R2[id] : R3[id];
          var resuelto = r && (r.resuelta || r.resuelto);
          p = resuelto ? puntajeDesafio(r.acierto, r.asistido) : 0;
          estado = !resuelto ? "pendiente" : r.asistido ? "asistido" : r.acierto === 1 ? "primero" : r.acierto === 2 ? "segundo" : "fallido";
          errores += r ? r.errores : 0;
        }
        suma += p;
        if (estado === "primero") primero++; else if (estado === "segundo") segundo++; else if (estado === "asistido") asistidos++; else if (estado === "pendiente") pendientes++; else fallidos++;
        detalle.push({ habilidad: h.clave, id: id, refran: r ? (r.refran || r.id) : (h.clave === "interpretacion" ? id : null), puntaje: p, estado: estado });
      });
      var pct = ids.length ? (100 * suma) / ids.length : 0;
      return { clave: h.clave, nombre: h.nombre, corto: h.corto, peso: h.peso, etapa: h.etapa, items: ids.length, puntaje: suma, porcentaje: pct,
        nota: redondear(nota(pct)), primero: primero, segundo: segundo, fallidos: fallidos, asistidos: asistidos, pendientes: pendientes, errores: errores };
    });
    var pctFinal = hab.reduce(function (s, h) { return s + h.peso * h.porcentaje; }, 0);
    var t = function (k) { return hab.reduce(function (s, h) { return s + h[k]; }, 0); };
    return {
      habilidades: hab,
      porcentaje: pctFinal,
      nota: redondear(nota(pctFinal)),
      totalItems: t("items"),
      aciertos: t("primero") + t("segundo"),
      primerIntento: t("primero"),
      segundoIntento: t("segundo"),
      fallidos: t("fallidos"),
      asistidos: t("asistidos"),
      pendientes: t("pendientes"),
      errores: t("errores"),
      detalle: detalle
    };
  }

  DDH.Puntaje = {
    HABILIDADES: HABILIDADES,
    puntajeDesafio: puntajeDesafio,
    puntajePareja: puntajePareja,
    nota: nota,
    redondear: redondear,
    formatoNota: formatoNota,
    calcular: calcular
  };
})();
;

/* ===== js/interfaz.js ===== */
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
;

/* ===== js/recompensas.js ===== */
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
;

/* ===== js/envio.js ===== */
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
  function respuestasEtapa(r, n) {
    var out = {};
    if (!n || n === 1) {
      var R1 = (r.etapa1 || {}).pares || {}, pares = {};
      Object.keys(R1).forEach(function (id) { var x = R1[id]; pares[id] = { intentos: x.intentos || [], encontrado: !!x.encontrado, errores: x.errores || 0, asistido: !!x.asistido }; });
      out.pares = pares;
    }
    if (!n || n === 2) {
      var R2 = (r.etapa2 || {}).situaciones || {}, contexto = {};
      Object.keys(R2).forEach(function (id) { var x = R2[id]; contexto[id] = { elecciones: x.elecciones || [], acierto: x.acierto, asistido: !!x.asistido, resuelta: !!x.resuelta }; });
      out.contexto = contexto;
    }
    if (!n || n === 3) {
      var R3 = (r.etapa3 || {}).desafios || {}, desafios = {};
      Object.keys(R3).forEach(function (id) { var x = R3[id]; desafios[id] = { tipo: x.tipo, mecanica: x.mecanica || null, respuestas: x.respuestas || [], acierto: x.acierto, asistido: !!x.asistido, resuelto: !!x.resuelto }; });
      out.desafios = desafios;
    }
    return out;
  }
  /* etapa = 1, 2 o 3: informe de esa etapa · sin etapa: informe consolidado de la partida */
  function construirPayload(e, etapa) {
    var r = e.registro || {}, res = DDH.Puntaje.calcular(e);
    var habs = res.habilidades.filter(function (h) { return !etapa || h.etapa === etapa; });
    var pesoTotal = habs.reduce(function (s, h) { return s + h.peso; }, 0) || 1;
    var pct = etapa ? habs.reduce(function (s, h) { return s + h.peso * h.porcentaje; }, 0) / pesoTotal : res.porcentaje;
    var nota = etapa ? DDH.Puntaje.redondear(DDH.Puntaje.nota(pct)) : res.nota;
    var reg = etapa ? (r["etapa" + etapa] || {}) : null;
    var activo = etapa ? (reg.tiempoMs || 0) : ["etapa1", "etapa2", "etapa3"].reduce(function (s, k) { return s + ((r[k] || {}).tiempoMs || 0); }, 0);
    var album = DDH.Recompensas.album();
    return {
      tipo: "ddh-resultado",
      version: 6,
      informe: etapa ? "etapa" : "final",
      etapa: etapa || null,
      idPartida: e.id,
      token: e.tokenEnvio,
      modo: e.modo,
      sesion: (e.sesion && e.sesion.codigo) || "",
      jugador: { nombres: e.jugador.nombres, apellidos: e.jugador.apellidos, curso: e.jugador.curso },
      inicio: e.inicio,
      fin: (etapa ? reg.fin : e.fin) || new Date().toISOString(),
      tiempoActivoMs: activo,
      plan: { pares: e.plan.pares, contexto: e.plan.contexto, desafios: e.plan.desafios },
      respuestas: respuestasEtapa(r, etapa),
      recreativo: etapa ? null : {
        monedasGanadas: e.monedasGanadas || 0, monedasFinales: e.monedas || 0,
        copihuesPerdidos: e.copihuesPerdidos || 0, copihuesGanados: e.vidasGanadas || 0, recuperaciones: e.recuperaciones || 0,
        ayudas: sumaAyudas(e), compras: (e.compras || []).length, rachaMax: e.rachaMax || 0,
        sellosPartida: (e.sellos || []).slice(), sellosColeccion: Object.keys(album.sellos || {}).length
      },
      resultadoCliente: { nota: nota, porcentaje: Math.round(pct * 100) / 100, habilidades: habs.map(function (h) { return { clave: h.clave, nota: h.nota, porcentaje: Math.round(h.porcentaje * 100) / 100 }; }) },
      cliente: { juego: DDH.config.version, pantalla: (window.screen ? screen.width + "x" + screen.height : ""), tactil: "ontouchstart" in window }
    };
  }
  function idInforme(e, etapa) { return etapa ? e.id + "-E" + etapa : e.id; }

  /* ---------- Bandeja local ---------- */
  function bandeja() { return DDH.cargar("envios", []); }
  function guardarBandeja(l) { if (l.length) DDH.guardar("envios", l); else DDH.borrar("envios"); }
  function buscar(id) { return bandeja().filter(function (x) { return x.id === id; })[0] || null; }
  function actualizar(id, cambios) {
    var l = bandeja();
    l.forEach(function (x) { if (x.id === id) Object.keys(cambios).forEach(function (k) { x[k] = cambios[k]; }); });
    guardarBandeja(l);
  }
  function confirmado(e, etapa) {
    if (!etapa) return !!(e.envio && e.envio.estado === "confirmado");
    return !!(e.informes && e.informes[idInforme(e, etapa)]);
  }
  function meter(e, etapa) {
    var id = idInforme(e, etapa), l = bandeja();
    if (!l.some(function (x) { return x.id === id; })) {
      l.push({ id: id, partida: e.id, tipo: etapa ? "etapa" : "final", etapa: etapa || null, payload: construirPayload(e, etapa), estado: "pendiente", intentos: 0, error: "", creado: new Date().toISOString() });
      guardarBandeja(l);
    }
    return buscar(id);
  }
  /* informe consolidado (al terminar la partida) */
  function encolar(e) {
    if (e.modo !== "evaluada" || !e.terminada || confirmado(e)) return null;
    return meter(e, 0);
  }
  /* informe de una etapa (al terminarla) */
  function encolarEtapa(e, n) {
    if (e.modo !== "evaluada" || !e.jugador || !e.jugador.nombres) return null;
    if ((e.etapasCompletas || []).indexOf(n) === -1 || confirmado(e, n)) return null;
    return meter(e, n);
  }

  /* ---------- Confirmación y borrado de datos personales ---------- */
  function confirmar(id, v) {
    var item = buscar(id) || {};
    var l = bandeja().filter(function (x) { return x.id !== id; });
    guardarBandeja(l);
    var recibos = DDH.cargar("recibos", []);
    if (!recibos.some(function (r) { return r.id === id; })) recibos.push({ id: id, recibo: v.recibo, fecha: new Date().toISOString(), nota: v.notaOficial });
    DDH.guardar("recibos", recibos.slice(-40));
    var partida = item.partida || id.replace(/-E[123]$/, ""), deEtapa = /-E[123]$/.test(id);
    var e = DDH.estado && DDH.estado.id === partida ? DDH.estado : null;
    var p = e || DDH.cargar("partida", null);
    if (p && p.id === partida) {
      if (deEtapa) {
        p.informes = p.informes || {};
        p.informes[id] = { estado: "confirmado", recibo: v.recibo, notaOficial: v.notaOficial };
      } else {
        // informe consolidado confirmado: los nombres se borran del almacenamiento local
        // (quedan solo en memoria mientras la pantalla esté abierta)
        if (e && e.jugador && e.jugador.nombres) DDH.memoriaJugador = { nombres: e.jugador.nombres, apellidos: e.jugador.apellidos, curso: e.jugador.curso };
        p.jugador = { nombres: "", apellidos: "", curso: p.jugador ? p.jugador.curso : "", anonimo: true };
        p.envio = { estado: "confirmado", recibo: v.recibo, notaOficial: v.notaOficial, intento: v.intento, fecha: new Date().toISOString() };
      }
      if (e) DDH.guardarPartida(); else DDH.guardar("partida", p);
    }
    if (!deEtapa) DDH.borrar("ultimoJugador");
    try { window.dispatchEvent(new CustomEvent("ddh-envio-confirmado", { detail: { id: id, recibo: v.recibo, notaOficial: v.notaOficial, intento: v.intento } })); } catch (x) {}
  }

  /* ---------- Envío con verificación ----------
     estados: preparando · enviando · verificando · confirmado · pendiente · rechazado · sin_configurar.
     Varios paneles pueden seguir el mismo envío (oyentes). */
  var enCurso = {}, oyentes = {}, ultimo = {};
  function emitir(id, est, d) {
    ultimo[id] = { est: est, d: d || {} };
    (oyentes[id] || []).slice().forEach(function (f) { try { f(est, d || {}); } catch (x) {} });
  }
  function enviar(id, alEstado) {
    if (!configurado()) { if (alEstado) alEstado("sin_configurar", {}); return Promise.resolve("sin_configurar"); }
    if (alEstado) {
      (oyentes[id] = oyentes[id] || []).push(alEstado);
      if (enCurso[id] && ultimo[id]) alEstado(ultimo[id].est, ultimo[id].d);
    }
    if (enCurso[id]) return enCurso[id];
    var item = buscar(id);
    if (!item) {
      // ¿ya se confirmó (por ejemplo, con el reintento automático al volver la conexión)?
      var rc = DDH.cargar("recibos", []).filter(function (r) { return r.id === id; })[0];
      var r0 = rc ? "confirmado" : "rechazado";
      emitir(id, r0, rc ? { recibo: rc.recibo, notaOficial: rc.nota } : { mensaje: "No hay resultados guardados para esta partida." });
      delete oyentes[id];
      return Promise.resolve(r0);
    }
    var p = (async function () {
      actualizar(id, { intentos: (item.intentos || 0) + 1, ultimoIntento: new Date().toISOString() });
      emitir(id, "enviando");
      var resp = null, fallo = null;
      try { resp = await post(item.payload); } catch (x) { fallo = x; }
      if (resp && resp.ok === false && !resp.reintentar) {
        actualizar(id, { estado: "rechazado", error: resp.error || "Envío rechazado" });
        emitir(id, "rechazado", { mensaje: resp.error || "El servidor rechazó el envío." });
        return "rechazado";
      }
      emitir(id, "verificando");
      // verificación independiente (también cuando el POST falló: pudo llegar igual)
      var esperas = resp && resp.ok ? [300, 2000, 4000] : [1500, 4000, 8000];
      for (var k = 0; k < esperas.length; k++) {
        await espera(esperas[k]);
        var v = null;
        try { v = await jsonp({ accion: "verificar", id: id, token: item.payload.token }, 20000); } catch (x) { fallo = fallo || x; continue; }
        if (v && v.ok && v.estado === "registrado" && v.recibo && (!resp || !resp.recibo || resp.recibo === v.recibo)) {
          confirmar(id, v);
          emitir(id, "confirmado", { recibo: v.recibo, notaOficial: v.notaOficial, intento: v.intento, observado: v.observado });
          return "confirmado";
        }
        if (v && v.ok === false && v.error) fallo = new Error(v.error);
      }
      var msg = resp && resp.ok === false ? (resp.error || "El servidor está ocupado.") : fallo ? (fallo.message === "sin_conexion" || fallo.name === "TypeError" ? "Sin conexión con el servidor." : fallo.message === "tiempo_agotado" || fallo.name === "AbortError" ? "El servidor tardó demasiado en responder." : "No se pudo comprobar la recepción.") : "El servidor no confirmó la recepción.";
      actualizar(id, { estado: "pendiente", error: msg });
      emitir(id, "pendiente", { mensaje: msg });
      return "pendiente";
    })();
    enCurso[id] = p;
    function fin() { delete enCurso[id]; delete oyentes[id]; }
    p.then(fin, fin);
    return p;
  }
  function reintentarPendientes(alTerminar) {
    if (!configurado()) return;
    // un solo aviso al final, aunque se confirmen varios informes a la vez
    var ok = 0;
    var envios = bandeja().map(function (x) {
      return enviar(x.id, function (estado, d) {
        if (estado === "confirmado") { ok++; if (alTerminar) alTerminar(estado, d); }
      });
    });
    if (envios.length) Promise.all(envios).then(function () {
      if (ok && DDH.Recompensas) DDH.Recompensas.aviso(ok === 1 ? "Informe enviado correctamente" : ok + " informes enviados correctamente", "libro");
    });
  }
  window.addEventListener("online", function () { reintentarPendientes(); });

  /* ---------- Panel del envío (fin de cada etapa y pantalla de resultados) ---------- */
  var TEXTOS = {
    preparando: "Preparando tus resultados…",
    enviando: "Enviando tus resultados al servidor del liceo…",
    verificando: "Comprobando que tu informe quedó guardado…",
    sin_configurar: "El envío de informes aún no está configurado en este juego. Tus resultados quedaron guardados en este dispositivo: avísale a tu profesor.",
    pendiente: "No se pudo confirmar la recepción. Tus resultados quedaron guardados en este dispositivo y puedes reintentar sin que se dupliquen.",
    rechazado: "El servidor no aceptó el envío."
  };
  function pendientesDeEtapa(e) { return bandeja().filter(function (x) { return x.partida === e.id && x.tipo === "etapa"; }); }
  function panel(e, etapa) {
    etapa = etapa || 0;
    var id = idInforme(e, etapa);
    var caja = el("section", { class: "envio-panel vineta" + (etapa ? " envio-etapa" : ""), "aria-labelledby": "envio-t-" + id, role: "region" });
    caja.appendChild(el("h2", { id: "envio-t-" + id, text: etapa ? "Informe de la Etapa " + etapa + " para tu profesor" : "Informe final (consolidado) para tu profesor" }));
    var icono = el("span", { class: "envio-ico", "aria-hidden": "true" });
    var estado = el("p", { class: "envio-estado", role: "status", "aria-live": "polite" });
    caja.appendChild(el("div", { class: "envio-fila" }, [icono, estado]));
    var detalle = el("p", { class: "envio-detalle" });
    caja.appendChild(detalle);
    var lista = etapa ? null : el("ul", { class: "envio-etapas" });
    if (lista) caja.appendChild(lista);
    var botones = el("div", { class: "final-botones envio-botones" });
    caja.appendChild(botones);
    var autos = 0, reloj = null;

    // en el panel final: estado de los tres informes de etapa
    function pintarLista() {
      if (!lista) return;
      lista.innerHTML = "";
      var pend = pendientesDeEtapa(e).map(function (x) { return x.etapa; });
      [1, 2, 3].forEach(function (n) {
        var ok = confirmado(e, n), r = ok ? e.informes[idInforme(e, n)] : null;
        var txt = ok ? "enviado ✓ · recibo " + r.recibo : pend.indexOf(n) !== -1 ? "pendiente: se reintentará" : "sin registro en este dispositivo";
        lista.appendChild(el("li", { class: ok ? "ok" : pend.indexOf(n) !== -1 ? "pend" : "", html: "<b>Etapa " + n + ":</b> " + DDH.esc(txt) }));
      });
    }
    function pintar(est, d) {
      d = d || {};
      if (reloj) { clearInterval(reloj); reloj = null; }
      caja.setAttribute("data-estado", est);
      botones.innerHTML = ""; detalle.textContent = "";
      icono.innerHTML = DDH.icono(est === "confirmado" ? "estrella" : est === "pendiente" || est === "rechazado" || est === "sin_configurar" ? "cerrar" : "reloj");
      if (est === "confirmado") {
        estado.innerHTML = etapa ? "<b>Informe de la etapa enviado correctamente.</b> El servidor confirmó que quedó guardado." : "<b>Informe enviado correctamente.</b> El servidor confirmó que tu informe final quedó guardado.";
        var queda = pendientesDeEtapa(e).length;
        detalle.innerHTML = "Recibo: <b class=\"envio-recibo\">" + DDH.esc(d.recibo) + "</b>" + (d.intento ? " · Intento n.° " + d.intento : "") +
          (d.notaOficial !== undefined && d.notaOficial !== null ? " · " + (etapa ? "Nota de la etapa" : "Nota registrada") + ": <b>" + DDH.Puntaje.formatoNota(d.notaOficial) + "</b>" : "") + "." +
          (etapa ? "" : queda ? " Tus nombres se borrarán de este dispositivo cuando se confirmen los informes de etapa pendientes." : " Tus nombres ya se borraron de este dispositivo.");
        if (!etapa) DDH.sonar("exito");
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
      pintarLista();
    }
    function iniciar() {
      pintar("preparando");
      enviar(id, pintar);
      // el panel final también reintenta los informes de etapa que hayan quedado pendientes
      if (!etapa) pendientesDeEtapa(e).forEach(function (x) { enviar(x.id, function () { pintarLista(); }); });
    }
    // si un envío se confirma en segundo plano (reintento automático), el panel se actualiza
    function alConfirmar(ev) {
      if (!document.body.contains(caja)) return window.removeEventListener("ddh-envio-confirmado", alConfirmar);
      if (ev.detail && ev.detail.id === id && caja.getAttribute("data-estado") !== "confirmado") pintar("confirmado", ev.detail);
      else pintarLista();
    }
    window.addEventListener("ddh-envio-confirmado", alConfirmar);
    if (confirmado(e, etapa)) {
      pintar("confirmado", etapa ? e.informes[id] : e.envio);
      if (!etapa && pendientesDeEtapa(e).length && configurado()) setTimeout(function () { pendientesDeEtapa(e).forEach(function (x) { enviar(x.id, function () { pintarLista(); }); }); }, 600);
    }
    else if (!configurado()) { if (etapa) encolarEtapa(e, etapa); else encolar(e); pintar("sin_configurar"); }
    else { if (etapa) encolarEtapa(e, etapa); else encolar(e); setTimeout(iniciar, 600); }
    return caja;
  }

  /* ---------- Aviso de envíos pendientes (portada) ---------- */
  function avisoPendientes(cont) {
    var l = bandeja();
    if (!l.length) return null;
    var a = el("div", { class: "envio-aviso vineta", role: "status" });
    var txt = el("p", { html: "Hay <b>" + l.length + "</b> informe(s) de evaluación (de etapa o finales) pendientes de envío en este dispositivo." });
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
    encolarEtapa: encolarEtapa,
    enviar: enviar,
    reintentarPendientes: reintentarPendientes,
    panel: panel,
    avisoPendientes: avisoPendientes,
    jsonp: jsonp
  };
})();
;

/* ===== js/escenas/portada.js ===== */
/* =========================================================
   Del dicho al hecho · escenas/portada.js
   Portada tipo revista de historietas. Cada vez que se abre
   se imprime una "edición" distinta: número, colores,
   escenario, pose de Don Peiro, personajes, titulares.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var el = DDH.el;

  var PALETAS = [
    { id: "a", banda: "#C2552D", letra: "#F4C430", sombra: "#1F3F66", fondo: "#F4C430", pie: "#1F3F66" },
    { id: "b", banda: "#2F6690", letra: "#F4C430", sombra: "#C8312B", fondo: "#E9C46A", pie: "#C2552D" },
    { id: "c", banda: "#4F8A3C", letra: "#FFF8E6", sombra: "#C2552D", fondo: "#F4C430", pie: "#1E140D" },
    { id: "d", banda: "#F4C430", letra: "#C8312B", sombra: "#1F3F66", fondo: "#C2552D", pie: "#1F3F66" },
    { id: "e", banda: "#D99A2B", letra: "#FFF8E6", sombra: "#C8312B", fondo: "#2F6690", pie: "#C8312B" },
    { id: "f", banda: "#C8312B", letra: "#FFF8E6", sombra: "#D99A2B", fondo: "#7FB3D5", pie: "#1F3F66" }
  ];
  var ESPECIALES = ["¡Edición especial de Fiestas Patrias!", "¡Especial de verano!", "¡Número de colección!", "¡Edición de invierno!", "¡De la feria a la caleta!", "¡Número aniversario!", "¡Edición del barrio!", "¡Especial dichos chilenos!"];
  var DESTACADOS = ["¡3 aventuras completas!", "¡Con los dichos más chilenos!", "¡Gana monedas de oro!", "¡Desafíos de ingenio!", "¡Los enredos del barrio!", "¡Pon a prueba tu ingenio!"];
  var GLOBOS = [
    "¡Camarón que se duerme se lo lleva la corriente!",
    "¡Del dicho al hecho hay mucho trecho!",
    "¡Más vale pájaro en mano que cien volando!",
    "¡Al que madruga, Dios lo ayuda!",
    "¡A caballo regalado no se le miran los dientes!",
    "¡Cuando el río suena, piedras trae!",
    "¡No hay mal que por bien no venga!",
    "¡Perro que ladra no muerde!",
    "¡Dime con quién andas y te diré quién eres!",
    "¡En casa de herrero, cuchillo de palo!"
  ];
  var ONOS = ["¡PAF!", "¡ZAS!", "¡PLOP!", "¡CHAN!", "¡BUM!", "¡TOING!", "¡CRAC!", "¡GLUP!"];
  var POSES = ["saludando", "celebrando", "senalando", "riendose", "sorprendido", "aconsejando", "explicando"];
  var MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

  /* Genera una edición evitando repetir lo de la edición anterior */
  function nuevaEdicion() {
    var previa = DDH.cargar("edicion", null) || {};
    var numero = (previa.numero || 0) + 1;
    var az = new DDH.Azar(DDH.nuevaSemilla());
    var claves = DDH.Escenarios.lista.map(function (e) { return e.clave; });
    var elenco = DDH.Personajes.elenco.map(function (p) { return p.id; });
    var ed = {
      numero: numero,
      semilla: az.entero(1, 1e9),
      paleta: az.unoEvitando(PALETAS.map(function (p) { return p.id; }), [previa.paleta]),
      escenario: az.unoEvitando(claves, [previa.escenario]),
      hora: az.uno(DDH.Escenarios.horas),
      pose: az.unoEvitando(POSES, [previa.pose]),
      elenco: az.mezclar(elenco.filter(function (id) { return (previa.elenco || []).indexOf(id) === -1; })).slice(0, 2),
      especial: az.unoEvitando(ESPECIALES, [previa.especial]),
      destacado: az.unoEvitando(DESTACADOS, [previa.destacado]),
      globo: az.unoEvitando(GLOBOS, [previa.globo]),
      ono: az.unoEvitando(ONOS, [previa.ono]),
      precio: az.uno([200, 250, 300, 350, 400, 500]),
      ladoDon: az.uno(["izq", "der"])
    };
    DDH.guardar("edicion", ed);
    DDH.edicionActual = numero;
    return ed;
  }

  function codigoBarras(az) {
    var s = '<svg viewBox="0 0 90 40" class="rv-barras" aria-hidden="true"><rect width="90" height="40" fill="#FFF"/>';
    var x = 5;
    while (x < 85) { var w = az.uno([1, 1, 2, 3]); s += '<rect x="' + x + '" y="4" width="' + w + '" height="26" fill="#1E140D"/>'; x += w + az.uno([1, 2, 2, 3]); }
    s += '<text x="45" y="38" text-anchor="middle" font-family="Rotulo, Impact" font-size="8" fill="#1E140D">7 80' + az.entero(1000, 9999) + " " + az.entero(10000, 99999) + "</text></svg>";
    return s;
  }

  DDH.registrarEscena("portada", function (pagina) {
    var ed = nuevaEdicion();
    var pal = PALETAS.filter(function (p) { return p.id === ed.paleta; })[0] || PALETAS[0];
    var az = new DDH.Azar(ed.semilla);
    var hoy = new Date();

    pagina.classList.add("mesa");
    var contenido = el("div", { class: "portada-contenido" });
    pagina.appendChild(contenido);

    /* ---------- La revista ---------- */
    var rev = el("article", { class: "revista grano", "aria-label": "Portada de la revista Del dicho al hecho, edición número " + ed.numero });
    rev.style.setProperty("--rv-banda", pal.banda);
    rev.style.setProperty("--rv-fondo", pal.fondo);
    rev.style.setProperty("--rv-pie", pal.pie);

    // Cabecera
    var cab = el("header", { class: "rv-cabecera trama" });
    cab.appendChild(el("div", { class: "rv-numero" }, [
      el("span", { class: "rv-n", text: "N° " + ed.numero }),
      el("span", { class: "rv-precio", text: "$" + ed.precio }),
      el("span", { class: "rv-fecha", text: MESES[hoy.getMonth()] + " " + hoy.getFullYear() })
    ]));
    cab.appendChild(el("h1", { class: "rv-titulo", "data-foco": "", html: DDH.titular(["DEL DICHO", "AL HECHO"], { relleno: pal.letra, sombra: pal.sombra, ancho: 620 }) }));
    cab.appendChild(el("div", { class: "rv-logo" }, [el("img", { src: "assets/logo-lmb.png", alt: "Liceo Manuel Bulnes" })]));
    rev.appendChild(cab);
    rev.appendChild(el("div", { class: "rv-cinta" }, [el("span", { text: "Las aventuras de Don Peiro" })]));

    // Arte de portada
    var arte = el("div", { class: "rv-arte vineta" });
    arte.innerHTML = DDH.Escenarios.svg(ed.escenario, { hora: ed.hora, azar: new DDH.Azar(ed.semilla + 7) });
    var actores = el("div", { class: "rv-actores lado-" + ed.ladoDon });
    var secundarios = ed.elenco.map(function (id, i) {
      var base = DDH.Personajes.buscar(id) || DDH.Personajes.elenco[i];
      var r = DDH.Personajes.variar(base, az, { expresion: az.uno(["feliz", "sorprendido", "picaro", "preocupado"]) });
      var caja = el("div", { class: "rv-secundario rv-sec-" + i, html: DDH.Personajes.svg(r, { voltear: i === 1 }) });
      return caja;
    });
    var donCaja = el("div", { class: "rv-don" });
    actores.appendChild(secundarios[0]);
    actores.appendChild(donCaja);
    actores.appendChild(secundarios[1]);
    arte.appendChild(actores);
    var dp = DDH.DonPeiro.crear(donCaja, { pose: ed.pose });

    var globo = el("div", { class: "globo rv-globo cola-abajo-der", text: ed.globo });
    arte.appendChild(globo);
    var ono = el("div", { class: "rv-ono", html: DDH.onomatopeya(ed.ono, { azar: az }) });
    arte.appendChild(ono);
    var destacado = el("div", { class: "rv-destacado" });
    destacado.innerHTML = '<svg viewBox="0 0 200 200" aria-hidden="true"><g filter="url(#trazo1)"><polygon points="' + DDH.puntas(100, 100, 96, 96, 16, 0.18, az) + '" fill="#C8312B" stroke="#1E140D" stroke-width="5"/></g></svg>';
    destacado.appendChild(el("span", { text: ed.destacado }));
    arte.appendChild(destacado);
    rev.appendChild(arte);

    // Pie de portada
    var pie = el("footer", { class: "rv-pie" });
    pie.appendChild(el("div", { class: "rv-pie-texto" }, [
      el("strong", { text: DDH.config.liceo }),
      el("span", { text: DDH.config.profesor + " · " + DDH.config.asignatura + " · " + DDH.config.nivel })
    ]));
    pie.appendChild(el("img", { class: "rv-slep", src: "assets/logo-slep.png", alt: "SLEP Valle Diguillín" }));
    pie.appendChild(el("div", { html: codigoBarras(az) }));
    rev.appendChild(pie);
    rev.appendChild(el("div", { class: "rv-especial", text: ed.especial }));
    contenido.appendChild(rev);

    /* ---------- Menú ---------- */
    var menu = el("nav", { class: "portada-menu", "aria-label": "Menú principal" });
    var hay = DDH.hayPartidaGuardada();
    var guardada = hay ? DDH.cargar("partida", null) : null;
    menu.appendChild(DDH.boton("Nueva partida", { icono: "flecha", estilo: "amarillo", clase: "boton-grande", giro: -1.5, alClic: function () {
      DDH.ir("registro");
    } }));
    menu.appendChild(DDH.boton("Continuar partida", {
      icono: "libro", estilo: "azul", giro: 1, deshabilitado: !hay,
      sub: guardada ? guardada.jugador.nombres.split(" ")[0] + " · " + (guardada.terminada ? "ver resultados" : guardada.etapasCompletas.length >= 3 ? "revista terminada" : "etapa " + guardada.etapa) : "No hay partidas guardadas",
      alClic: function () {
        var p = DDH.continuarPartida();
        if (!p) return;
        var destino = p.terminada ? "resultados" : p.escena && p.escena !== "portada" ? p.escena : "indice";
        DDH.ir(destino, p.datosEscena || {});
      }
    }));
    var fila = el("div", { class: "portada-fila" });
    fila.appendChild(DDH.boton("Cómo jugar", { icono: "libro", alClic: DDH.comoJugar }));
    fila.appendChild(DDH.botonSonido());
    fila.appendChild(DDH.boton("Créditos", { icono: "estrella", alClic: DDH.creditos }));
    menu.appendChild(fila);
    contenido.appendChild(menu);
    // informes de evaluación que no alcanzaron a enviarse
    if (DDH.Envio) DDH.Envio.avisoPendientes(menu);

    // Interacción: tocar a Don Peiro lo hace reaccionar
    var reacciones = ["riendose", "sorprendido", "celebrando", "pensando", "aconsejando", "saludando"];
    donCaja.setAttribute("role", "button");
    donCaja.setAttribute("tabindex", "0");
    donCaja.setAttribute("aria-label", "Saludar a Don Peiro");
    function reaccionar() {
      var p = DDH.azar.unoEvitando(reacciones, [dp.poseActual()]);
      dp.pose(p);
      DDH.sonar(p === "riendose" ? "risa" : p === "sorprendido" ? "sorpresa" : "boing");
      DDH.lanzarOnomatopeya(arte, DDH.azar.uno(ONOS), { x: 50, y: 30 });
    }
    donCaja.addEventListener("click", reaccionar);
    donCaja.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); reaccionar(); } });

    // Los ojos de Don Peiro siguen el puntero
    function mirar(ev) {
      var r = donCaja.getBoundingClientRect();
      var x = ((ev.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2));
      var y = ((ev.clientY - (r.top + r.height * 0.3)) / (window.innerHeight / 2));
      dp.mirar(x * 1.6, y * 1.6);
    }
    window.addEventListener("pointermove", mirar);

    return {
      alMostrar: function () { ono.classList.add("aparece"); },
      limpiar: function () { window.removeEventListener("pointermove", mirar); dp.destruir(); }
    };
  });
})();
;

/* ===== js/escenas/registro.js ===== */
/* =========================================================
   Del dicho al hecho · escenas/registro.js
   "Cupón de suscripción": nombres, apellidos y curso.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var el = DDH.el;

  function capitalizar(t) {
    return t.trim().replace(/\s+/g, " ").toLowerCase().replace(/(^|[\s-])([a-záéíóúñü])/g, function (m, a, b) { return a + b.toUpperCase(); });
  }
  var VALIDO = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]{2,40}$/;

  DDH.registrarEscena("registro", function (pagina) {
    var previo = DDH.memoriaJugador || (DDH.cargar("partida", null) || {}).jugador || DDH.cargar("ultimoJugador", null) || {};
    var previoModo = DDH.cargar("ultimoModo", null) || {};
    pagina.classList.add("con-escenario");

    var cont = el("div", { class: "registro" });
    pagina.appendChild(cont);

    // Viñeta superior con Don Peiro
    var vin = el("div", { class: "vineta registro-vineta" });
    vin.innerHTML = DDH.Escenarios.svg("liceo", { hora: DDH.azar.uno(["manana", "tarde"]) });
    cont.appendChild(vin);
    var cartucho = el("div", { class: "cartucho registro-cartucho", text: "Mientras tanto, a la entrada del liceo…" });
    vin.appendChild(cartucho);
    var donCaja = el("div", { class: "registro-don" });
    vin.appendChild(donCaja);
    var dp = DDH.DonPeiro.crear(donCaja, { pose: "saludando" });
    var globo = el("div", { class: "globo cola-izq registro-globo", role: "status", "aria-live": "polite" });
    vin.appendChild(globo);

    function decir(t, pose) {
      globo.textContent = t;
      globo.classList.remove("pop"); void globo.offsetWidth; globo.classList.add("pop");
      if (pose) dp.pose(pose);
      dp.hablar(true);
      setTimeout(function () { dp.hablar(false); }, Math.min(2600, 40 * t.length));
    }
    decir("¡Buenas, buenas! Soy Don Peiro. Antes de abrir la revista, llena tu cupón de lector.", "saludando");

    // Cupón
    var form = el("form", { class: "cupon", novalidate: true, autocomplete: "on" });
    form.appendChild(el("div", { class: "cupon-tijera", "aria-hidden": "true", html: DDH.icono("descarte") }));
    form.appendChild(el("h2", { class: "cupon-titulo", "data-foco": "", text: "Cupón del lector" }));
    form.appendChild(el("p", { class: "cupon-bajada", text: "Recórtalo, llénalo y entra a la aventura." }));

    function campo(id, etiqueta, valor, tipo) {
      var c = el("div", { class: "campo" });
      c.appendChild(el("label", { for: id, text: etiqueta }));
      var inp;
      if (tipo === "select") {
        inp = el("select", { id: id, name: id, required: true });
        inp.appendChild(el("option", { value: "", text: "Elige tu curso…" }));
        DDH.config.cursos.forEach(function (c2) { inp.appendChild(el("option", { value: c2, text: c2, selected: valor === c2 ? true : null })); });
      } else {
        inp = el("input", { id: id, name: id, type: "text", required: true, maxlength: "40", value: valor || "", autocomplete: id === "nombres" ? "given-name" : "family-name", spellcheck: "false", autocapitalize: "words" });
      }
      c.appendChild(inp);
      c.appendChild(el("span", { class: "campo-error", "aria-live": "polite" }));
      form.appendChild(c);
      return inp;
    }
    // ¿Evaluación o práctica?
    var servidor = DDH.Envio && DDH.Envio.configurado();
    var CFG = window.DDH_CONFIG || {};
    var modoCaja = el("fieldset", { class: "campo cupon-modo" });
    modoCaja.appendChild(el("legend", { text: "¿Cómo vas a jugar?" }));
    function opcionModo(valor, titulo, detalle, deshabilitada) {
      var id = "modo-" + valor;
      var inp = el("input", { type: "radio", name: "modo", id: id, value: valor, disabled: deshabilitada ? true : null });
      var lab = el("label", { for: id, class: "modo-op" + (deshabilitada ? " deshabilitada" : "") }, [inp, el("span", { class: "modo-txt" }, [el("b", { text: titulo }), el("small", { text: detalle })])]);
      modoCaja.appendChild(lab);
      return inp;
    }
    // código de sesión: solo si el profesor lo activa en config.js (pedirCodigo: true)
    var pedirCodigo = CFG.pedirCodigo === true;
    var rEval = opcionModo("evaluada", "Evaluación", !servidor ? "El profesor aún no activa el envío de informes en este juego." : pedirCodigo ? "Con el código que te da tu profesor. Al terminar cada etapa se envía un informe." : "Al terminar cada etapa y al final de la partida se envía un informe a tu profesor.", !servidor);
    var rPrac = CFG.permitirPractica === false ? null : opcionModo("practica", "Práctica", "Para entrenar: no genera informe ni nota oficial.", false);
    var codigoCaja = el("div", { class: "campo cupon-codigo" });
    codigoCaja.appendChild(el("label", { for: "codigo", text: "Código de sesión (te lo da tu profesor)" }));
    var codigo = el("input", { id: "codigo", name: "codigo", type: "text", maxlength: "20", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", value: previoModo.codigo || "", inputmode: "text" });
    codigoCaja.appendChild(codigo);
    codigoCaja.appendChild(el("span", { class: "campo-error", "aria-live": "polite" }));
    modoCaja.appendChild(codigoCaja);
    var errModo = el("span", { class: "campo-error modo-error", "aria-live": "polite" });
    modoCaja.appendChild(errModo);
    function elegido() { return rEval.checked ? "evaluada" : rPrac && rPrac.checked ? "practica" : ""; }
    function verModo() { var ocultar = !pedirCodigo || elegido() !== "evaluada"; codigoCaja.hidden = ocultar; codigoCaja.style.display = ocultar ? "none" : ""; }
    if (servidor && previoModo.modo !== "practica") rEval.checked = true; else if (rPrac) rPrac.checked = true;
    [rEval, rPrac].forEach(function (r) { if (r) r.addEventListener("change", function () { verModo(); errModo.textContent = ""; decir(elegido() === "evaluada" ? (pedirCodigo ? "¡Evaluación! Escribe el código de tu profesor." : "¡Evaluación! Tu profesor recibirá un informe de cada etapa y uno final.") + " Tranquilo: puedes usar pistas y equivocarte una vez." : "¡Práctica! Aquí se entrena sin presión: no hay informe para el profesor.", "explicando"); }); });
    codigo.addEventListener("input", function () { codigo.value = codigo.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""); marcar(codigo, ""); });
    verModo();

    var nombres = campo("nombres", "Nombres", previo.nombres);
    var apellidos = campo("apellidos", "Apellidos", previo.apellidos);
    var curso = campo("curso", "Curso", previo.curso, "select");
    form.appendChild(modoCaja);

    var acciones = el("div", { class: "cupon-acciones" });
    var listo = DDH.boton("¡Listo, a la aventura!", { icono: "flecha", estilo: "amarillo", clase: "boton-grande" });
    listo.type = "submit";
    acciones.appendChild(listo);
    acciones.appendChild(DDH.boton("Volver a la portada", { alClic: function () { DDH.ir("portada", {}, { direccion: "atras" }); } }));
    form.appendChild(acciones);
    cont.appendChild(form);

    function marcar(inp, msg) {
      var err = inp.parentNode.querySelector(".campo-error");
      err.textContent = msg || "";
      inp.classList.toggle("invalido", !!msg);
      inp.setAttribute("aria-invalid", msg ? "true" : "false");
      if (msg) { inp.classList.remove("sacude"); void inp.offsetWidth; inp.classList.add("sacude"); }
    }
    [nombres, apellidos].forEach(function (i) {
      i.addEventListener("input", function () { marcar(i, ""); });
      i.addEventListener("focus", function () { dp.pose("explicando"); dp.mirar(0.2, 0.9); });
    });
    curso.addEventListener("change", function () { marcar(curso, ""); if (curso.value) decir("¡" + curso.value + "! Buen curso, sí señor.", "celebrando"); });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var n = capitalizar(nombres.value), a = capitalizar(apellidos.value), c = curso.value;
      var ok = true;
      if (!VALIDO.test(n)) { marcar(nombres, n ? "Usa solo letras (2 a 40)." : "Escribe tus nombres."); ok = false; }
      if (!VALIDO.test(a)) { marcar(apellidos, a ? "Usa solo letras (2 a 40)." : "Escribe tus apellidos."); ok = false; }
      if (!c) { marcar(curso, "Elige tu curso."); ok = false; }
      var modo = elegido();
      if (!modo) { errModo.textContent = "Elige evaluación o práctica."; ok = false; }
      var cod = codigo.value.trim();
      if (pedirCodigo && modo === "evaluada" && !/^[A-Z0-9-]{3,20}$/.test(cod)) { marcar(codigo, "Escribe el código de tu profesor."); ok = false; }
      if (!ok) {
        DDH.sonar("error");
        decir("¡Pucha! Al cupón le falta algo. «El que no llora, no mama»: revisa lo marcado en rojo.", "preocupado");
        var primero = form.querySelector(".invalido"); if (primero) primero.focus();
        return;
      }
      nombres.value = n; apellidos.value = a;
      var jugador = { nombres: n, apellidos: a, curso: c };
      if (modo === "evaluada" && !pedirCodigo) {
        comenzar(jugador, { modo: "evaluada", sesion: null });
        return;
      }
      if (modo === "evaluada") {
        listo.disabled = true;
        decir("Un momentito: estoy revisando el código con el liceo…", "pensando");
        DDH.Envio.validarSesion(cod, c).then(function (r) {
          listo.disabled = false;
          if (!r || !r.ok) { marcar(codigo, (r && r.error) || "No pude revisar el código."); decir("Mmm, el liceo no me reconoce ese código. Pregúntale a tu profesor.", "preocupado"); DDH.sonar("error"); return; }
          if (!r.valida) { marcar(codigo, r.mensaje || "Ese código no está activo."); decir(r.mensaje || "Ese código no está activo ahora. Pregúntale a tu profesor.", "preocupado"); DDH.sonar("error"); return; }
          comenzar(jugador, { modo: "evaluada", sesion: { codigo: cod, curso: r.curso || "", verificada: true } });
        }, function () {
          listo.disabled = false;
          decir("No pude comprobar el código ahora (¿sin internet?). Puedes jugar igual: se comprobará al enviar tu informe.", "preocupado");
          comenzar(jugador, { modo: "evaluada", sesion: { codigo: cod, curso: "", verificada: false } }, 3200);
        });
        return;
      }
      comenzar(jugador, { modo: "practica" });
    });
    function comenzar(jugador, op, demora) {
      DDH.guardar("ultimoJugador", jugador);
      DDH.guardar("ultimoModo", { modo: op.modo, codigo: op.sesion ? op.sesion.codigo : "" });
      DDH.nuevaPartida(jugador, op);
      DDH.sonar("exito");
      var hs = DDH.humor("saludo");
      decir(hs.texto + " Abramos la revista…", hs.pose || "celebrando");
      DDH.confeti(pagina, 30);
      setTimeout(function () { DDH.ir("indice"); }, demora || 2200);
    }

    return { limpiar: function () { dp.destruir(); } };
  });
})();
;

/* ===== js/escenas/indice.js ===== */
/* =========================================================
   Del dicho al hecho · escenas/indice.js
   "Índice de este número": las tres etapas como capítulos.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var el = DDH.el;

  var ESCENARIO_ETAPA = { 1: "feria", 2: "paradero", 3: "plaza" };
  DDH.ESCENARIO_ETAPA = ESCENARIO_ETAPA;

  DDH.registrarEscena("indice", function (pagina) {
    var e = DDH.estado || DDH.continuarPartida();
    if (!e) { setTimeout(function () { DDH.ir("portada", {}, { sinAnimacion: true }); }, 0); return {}; }
    pagina.classList.add("con-hud");

    var hud = DDH.HUD(pagina, {});
    var cuerpo = el("main", { class: "indice" });
    pagina.appendChild(cuerpo);

    cuerpo.appendChild(el("div", { class: "indice-cabecera" }, [
      el("h1", { class: "indice-titulo", "data-foco": "", text: "Índice de este número" }),
      el("p", { class: "indice-lector", text: "Lector: " + (e.jugador.nombres ? e.jugador.nombres + " " + e.jugador.apellidos + " · " : "") + e.jugador.curso }),
      el("p", { class: "indice-modo modo-" + (e.modo || "practica"), text: e.modo === "evaluada" ? "Modo evaluación · informe por etapa y final" + (e.sesion && e.sesion.codigo ? " · código " + e.sesion.codigo : "") : "Modo práctica · sin informe" })
    ]));

    var lista = el("ol", { class: "indice-lista" });
    DDH.config.etapas.forEach(function (et) {
      var completa = e.etapasCompletas.indexOf(et.n) !== -1;
      var disponible = et.n === 1 || e.etapasCompletas.indexOf(et.n - 1) !== -1;
      var item = el("li", { class: "capitulo" + (completa ? " completa" : "") + (disponible ? "" : " bloqueada") });
      var b = el("button", { type: "button", class: "capitulo-boton vineta", disabled: disponible ? null : true, "aria-label": "Etapa " + et.n + ": " + et.titulo + (completa ? " (completada)" : disponible ? "" : " (bloqueada)") });
      var mini = el("div", { class: "capitulo-mini", html: DDH.Escenarios.svg(ESCENARIO_ETAPA[et.n], { hora: ["manana", "tarde", "atardecer"][et.n - 1], azar: new DDH.Azar(e.semilla + et.n) }) });
      b.appendChild(mini);
      b.appendChild(el("span", { class: "capitulo-num", text: String(et.n) }));
      b.appendChild(el("span", { class: "capitulo-textos" }, [
        el("span", { class: "capitulo-pre", text: "Capítulo " + et.n + " · pág. " + (et.n * 8 - 4) }),
        el("span", { class: "capitulo-nombre", text: et.titulo }),
        el("span", { class: "capitulo-hab", text: "Habilidad: " + et.habilidad })
      ]));
      var hechas = completa ? 3 : (e.rondasCompletas && e.rondasCompletas[et.n]) || 0;
      var pips = "";
      for (var r = 1; r <= DDH.config.rondas.length; r++) pips += '<i class="' + (r <= hechas ? "hecha" : "") + '"></i>';
      b.querySelector(".capitulo-textos").appendChild(el("span", { class: "capitulo-rondas", html: "Rondas: " + hechas + "/3 " + pips }));
      if (completa) b.appendChild(el("span", { class: "sello", text: "¡LEÍDO!" }));
      if (!disponible) b.appendChild(el("span", { class: "candado", "aria-hidden": "true", html: '<svg viewBox="0 0 40 48"><g filter="url(#trazo1)"><path d="M10 22 V14 C10 2 30 2 30 14 V22" fill="none" stroke="#1E140D" stroke-width="5"/><rect x="5" y="20" width="30" height="24" rx="4" fill="#D99A2B" stroke="#1E140D" stroke-width="3"/><circle cx="20" cy="31" r="4" fill="#1E140D"/></g></svg>' }));
      b.addEventListener("click", function () {
        DDH.sonar("clic");
        if (completa) {
          // Fase 5: lo respondido queda registrado; no se vuelve a jugar para no alterar la evaluación
          DDH.abrirModal("Capítulo " + et.n + " registrado", el("div", { class: "aviso-capitulo" }, [
            el("p", { text: "Tus respuestas de este capítulo ya quedaron guardadas para tu evaluación. Para practicar con refranes nuevos, termina la revista y elige «Jugar otra partida»." })
          ]));
          return;
        }
        e.etapa = et.n;
        DDH.ir("portadilla", { etapa: et.n });
      });
      item.appendChild(b);
      lista.appendChild(item);
    });
    cuerpo.appendChild(lista);

    var dlg = DDH.Dialogo(pagina, { pose: "saludando", clase: "dialogo-fijo" });
    var nombre = (e.jugador.nombres || "lector").split(" ")[0];
    var n = e.etapasCompletas.length;
    var lineas = n === 0 ? [
      { texto: "¡Hola, " + nombre + "! Esta es la revista de mis aventuras. Tiene tres capítulos y cada uno se juega en tres rondas.", pose: "saludando" },
      { texto: "Partimos por el primero: «Los pares». Los otros se abren cuando termines el anterior. ¡Toca el capítulo 1!", pose: "senalando" }
    ] : n < 3 ? [
      { texto: "¡Bien, " + nombre + "! Ya llevas " + n + " de 3 capítulos. «Paso a paso se llega lejos».", pose: "celebrando" },
      { texto: "Sigue con el capítulo " + (n + 1) + ". Te estoy esperando.", pose: "senalando" }
    ] : [
      { texto: "¡Leíste la revista completa, " + nombre + "! Mira tus resultados.", pose: "riendose" }
    ];
    dlg.decir(lineas);

    var extra = el("div", { class: "indice-extra" }, [
      DDH.boton("Almacén de la Mari", { icono: "tienda", alClic: function () { DDH.Recompensas.abrirTienda(); } }),
      DDH.boton("Mi álbum de sellos", { icono: "album", alClic: function () { DDH.Recompensas.abrirAlbum(); } })
    ]);
    cuerpo.appendChild(extra);
    if (n >= 3) {
      cuerpo.appendChild(el("div", { class: "indice-final" }, [DDH.boton("Ver mis resultados", { icono: "estrella", estilo: "amarillo", alClic: function () { DDH.ir("resultados"); } })]));
    }

    return { limpiar: function () { dlg.destruir(); } };
  });
})();
;

/* ===== js/escenas/etapa.js ===== */
/* =========================================================
   Del dicho al hecho · escenas/etapa.js
   Portadilla de capítulo, pantalla de etapa (interfaz común)
   y página final "Continuará…".
   En esta fase el área de juego muestra una vista previa
   visual; las mecánicas se programan en las fases 2, 3 y 4.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var el = DDH.el;

  var INSTRUCCIONES = {
    1: [
      { texto: "¡Llegamos a la feria! Aquí cada refrán perdió a su pareja: el significado que le corresponde.", pose: "explicando" },
      { texto: "Da vuelta una tarjeta y luego otra para leerlas. Mirar es gratis: puedes devolverlas y seguir buscando.", pose: "senalando" },
      { texto: "Cuando estés seguro, aprieta «¡Son pareja!». Tienes dos intentos confirmados por turno; si se agotan, se marchita un copihue.", pose: "aconsejando" },
      { texto: "¡Ojo! En cada mesa hay tarjetas trampa: significados que no tienen pareja. No te dejes engañar.", pose: "sorprendido" },
      { texto: "Son tres rondas de 3, 3 y 2 pares, cada vez más difíciles. ¡Vamos!", pose: "celebrando" }
    ],
    2: [
      { texto: "En el barrio siempre pasan cosas enredadas. Vas a leer historietas de tres o cuatro viñetas.", pose: "explicando" },
      { texto: "Fíjate en lo que hacen los personajes, en sus caras y en lo que dicen. Toca «Siguiente viñeta» para avanzar.", pose: "senalando" },
      { texto: "Al final eliges, entre cuatro refranes, el que mejor resume lo ocurrido. Tienes dos intentos confirmados.", pose: "aconsejando" },
      { texto: "Son tres rondas de 3, 3 y 2 historietas, cada vez más enredadas. ¡Partamos!", pose: "celebrando" }
    ],
    3: [
      { texto: "¡La plaza de armas! Aquí se lucen los que de verdad saben de dichos.", pose: "celebrando" },
      { texto: "Son 14 desafíos de tres tipos, mezclados: COMPLETAR refranes a los que les faltan palabras, CORREGIR refranes mal dichos y APLICAR un refrán para aconsejar a alguien.", pose: "explicando" },
      { texto: "Para completar, puedes elegir, arrastrar las palabras o simplemente tocarlas. Para corregir, toca la parte equivocada y elige el reemplazo.", pose: "senalando" },
      { texto: "Cuando aconsejes, la historieta seguirá según tu consejo… ¡y un mal consejo puede terminar en desastre! Tienes dos intentos por desafío.", pose: "aconsejando" },
      { texto: "Tres rondas: 5, 5 y 4 desafíos. ¡Del dicho al hecho! Adelante.", pose: "celebrando" }
    ]
  };

  /* ---------------------------------------------------------
     PORTADILLA DE CAPÍTULO
     --------------------------------------------------------- */
  DDH.registrarEscena("portadilla", function (pagina, datos) {
    var e = DDH.estado || DDH.continuarPartida();
    if (!e) { setTimeout(function () { DDH.ir("portada", {}, { sinAnimacion: true }); }, 0); return {}; }
    var n = datos.etapa || e.etapa || 1;
    var et = DDH.config.etapas[n - 1];
    if (e.etapaEnCurso !== n) {
      // nuevo capítulo: parte en la ronda 1 (los copihues se conservan de una etapa a otra)
      e.etapaEnCurso = n; e.ronda = 1; e.progreso = 0;
      e.rondasCompletas = e.rondasCompletas || {};
      if (e.etapasCompletas.indexOf(n) === -1) e.rondasCompletas[n] = 0;
    }
    e.etapa = n;
    DDH.guardarPartida();
    pagina.classList.add("portadilla", "con-dialogo");

    var fondo = el("div", { class: "portadilla-fondo", html: DDH.Escenarios.svg(DDH.ESCENARIO_ETAPA[n], { hora: ["manana", "tarde", "atardecer"][n - 1], azar: new DDH.Azar(e.semilla + n) }) });
    pagina.appendChild(fondo);
    var cab = el("div", { class: "portadilla-cabecera" }, [
      el("span", { class: "portadilla-cap cartucho", text: "Capítulo " + n + " · Habilidad: " + et.habilidad }),
      el("h1", { class: "portadilla-titulo", "data-foco": "", html: DDH.titular(tituloEnLineas(et.titulo), { relleno: ["#F4C430", "#FFF8E6", "#F4C430"][n - 1], sombra: ["#C8312B", "#2F6690", "#4F8A3C"][n - 1], ancho: 640 }) })
    ]);
    pagina.appendChild(cab);
    var ono = el("div", { class: "portadilla-ono", html: DDH.onomatopeya(["¡CHAN!", "¡ZAS!", "¡TOING!"][n - 1], {}) });
    pagina.appendChild(ono);

    var acciones = el("div", { class: "portadilla-acciones" });
    var textoBoton = (e.ronda || 1) > 1 ? "Seguir en la ronda " + e.ronda : "¡Comenzar etapa!";
    var comenzar = DDH.boton(textoBoton, { icono: "flecha", estilo: "amarillo", clase: "boton-grande", alClic: function () { DDH.ir("ronda", { etapa: n, ronda: e.ronda || 1 }); } });
    acciones.appendChild(comenzar);
    acciones.appendChild(DDH.boton("Volver al índice", { alClic: function () { DDH.ir("indice", {}, { direccion: "atras" }); } }));
    pagina.appendChild(acciones);

    var dlg = DDH.Dialogo(pagina, { pose: "explicando", clase: "dialogo-fijo dialogo-grande" });
    dlg.decir(INSTRUCCIONES[n]).then(function () { comenzar.classList.add("llama"); });

    return { limpiar: function () { dlg.destruir(); } };
  });

  function tituloEnLineas(t) {
    // "Los pares de Don Peiro" -> ["LOS PARES", "DE DON PEIRO"]
    var p = t.toUpperCase().split(" de don ".toUpperCase());
    return p.length === 2 ? [p[0], "DE DON " + p[1]] : [t.toUpperCase()];
  }

  /* ---------------------------------------------------------
     VISTAS PREVIAS DEL ÁREA DE JUEGO
     --------------------------------------------------------- */
  var MUESTRA = [
    { r: "Camarón que se duerme se lo lleva la corriente", s: "Quien se descuida pierde sus oportunidades." },
    { r: "A caballo regalado no se le miran los dientes", s: "Los regalos se agradecen sin ponerles defectos." },
    { r: "Más vale pájaro en mano que cien volando", s: "Es mejor lo seguro que mucho incierto." },
    { r: "Perro que ladra no muerde", s: "Quien amenaza mucho rara vez actúa." }
  ];

  /* ---------------------------------------------------------
     PRESENTACIÓN DE RONDA
     --------------------------------------------------------- */
  var FRASES_RONDA = {
    1: ["Partimos suavecito. «Despacio se llega lejos».", "Primera ronda: para entrar en calor."],
    2: ["¡Esto se pone bueno! Ahora hay que leer con más ojo.", "Segunda ronda: «El que la sigue, la consigue»."],
    3: ["¡La gran final del capítulo! Aquí se ve quién es quién.", "Última ronda: «Al que madruga, Dios lo ayuda». ¡Tú puedes!"]
  };
  DDH.registrarEscena("ronda", function (pagina, datos) {
    var e = DDH.estado || DDH.continuarPartida();
    if (!e) { setTimeout(function () { DDH.ir("portada", {}, { sinAnimacion: true }); }, 0); return {}; }
    var n = datos.etapa || e.etapa || 1, r = datos.ronda || e.ronda || 1;
    var et = DDH.config.etapas[n - 1], rd = DDH.config.rondas[r - 1];
    e.etapa = n; e.ronda = r; DDH.guardarPartida();
    pagina.classList.add("ronda-pagina", "ronda-" + r, "con-dialogo");

    var c = el("main", { class: "ronda" });
    c.appendChild(el("span", { class: "cartucho ronda-cap", text: "Capítulo " + n + " · " + et.titulo }));
    c.appendChild(el("h1", { class: "ronda-titulo", "data-foco": "", html: DDH.titular(["RONDA " + r], { relleno: ["#8DBF5A", "#F4C430", "#C8312B"][r - 1], sombra: "#1F3F66", ancho: 520 }) }));
    c.appendChild(el("p", { class: "ronda-nombre", text: rd.titulo + " · " + rd.nivel }));

    // Medallas de las tres rondas
    var medallas = el("ol", { class: "ronda-medallas", "aria-label": "Rondas del capítulo" });
    DDH.config.rondas.forEach(function (x) {
      var estado = x.n < r ? "hecha" : x.n === r ? "actual" : "pendiente";
      var li = el("li", { class: "medalla " + estado, "aria-label": "Ronda " + x.n + (estado === "hecha" ? " superada" : estado === "actual" ? " en juego" : " por jugar") });
      li.innerHTML = '<span class="medalla-disco">' + (estado === "hecha" ? DDH.icono("estrella") : "<b>" + x.n + "</b>") + "</span><small>" + x.nivel.replace("Nivel ", "") + "</small>";
      medallas.appendChild(li);
    });
    c.appendChild(medallas);
    var cuantos = DDH.Plan.cantidad(e, n, r);
    c.appendChild(el("p", { class: "ronda-meta", text: "En esta ronda: " + cuantos + " " + et.unidad + (n === 3 ? " (completar, corregir y aplicar)." : n === 1 ? ", más tarjetas trampa." : ".") }));
    var jugar = DDH.boton("¡A jugar la ronda " + r + "!", { icono: "flecha", estilo: "amarillo", clase: "boton-grande llama", alClic: function () { DDH.ir("etapa", { etapa: n, ronda: r }); } });
    c.appendChild(jugar);
    pagina.appendChild(c);
    pagina.appendChild(el("div", { class: "ronda-ono", html: DDH.onomatopeya(["¡VAMOS!", "¡ÁNIMO!", "¡FINAL!"][r - 1], {}) }));

    var dlg = DDH.Dialogo(pagina, { pose: r === 3 ? "aconsejando" : "celebrando", clase: "dialogo-fijo" });
    var previa = datos.superada ? "¡Ronda " + (r - 1) + " superada! " : "";
    var hr = DDH.azar.num() < 0.5 ? DDH.humor("ronda") : { texto: DDH.azar.uno(FRASES_RONDA[r]), pose: r === 3 ? "aconsejando" : "celebrando" };
    dlg.decir(previa + hr.texto, { pose: hr.pose });
    return {
      alMostrar: function () { if (datos.superada) { DDH.confeti(pagina, 30); DDH.sonar("exito"); } },
      limpiar: function () { dlg.destruir(); }
    };
  });

  /* ---------------------------------------------------------
     PANTALLA DE ETAPA (interfaz común a las tres)
     --------------------------------------------------------- */
  DDH.registrarEscena("etapa", function (pagina, datos) {
    var e = DDH.estado || DDH.continuarPartida();
    if (!e) { setTimeout(function () { DDH.ir("portada", {}, { sinAnimacion: true }); }, 0); return {}; }
    var n = datos.etapa || e.etapa || 1;
    var ronda = datos.ronda || e.ronda || 1;
    var et = DDH.config.etapas[n - 1], rd = DDH.config.rondas[ronda - 1];
    e.etapa = n; e.ronda = ronda;
    var az = new DDH.Azar(e.semilla + n * 31 + ronda * 7);
    pagina.classList.add("con-hud", "con-dialogo", "etapa-" + n);

    var dlg, juego = null;
    var hud = DDH.HUD(pagina, {
      etapa: n, ronda: ronda, total: DDH.Plan.cantidad(e, n, ronda),
      alUsarAyuda: function (a) {
        if (juego) return juego.usarAyuda(a);
        if (a.clave === "pista") dlg.decir("Pista: fíjate en la imagen del refrán y pregúntate qué enseña para la vida diaria, no lo que dice al pie de la letra.", { pose: "aconsejando" });
        if (a.clave === "descarte") { DDH.lanzarOnomatopeya(pagina, "¡ZAS!", { x: 50, y: 45 }); dlg.decir("¡Zas! Con las tijeras eliminaremos una alternativa incorrecta.", { pose: "senalando" }); }
        if (a.clave === "herradura") { e.protegido = true; DDH.guardarPartida(); dlg.decir("¡La herradura de la suerte! Tu próximo error no marchitará ningún copihue.", { pose: "celebrando" }); }
      }
    });

    var area = el("main", { class: "etapa-area etapa-area-juego" });
    pagina.appendChild(area);
    dlg = DDH.Dialogo(pagina, { pose: "explicando", clase: "dialogo-fijo dialogo-compacto" });

    juego = [DDH.JuegoPares, DDH.JuegoEnredos, DDH.JuegoDesafios][n - 1].montar(area, {
      estado: e, ronda: ronda, hud: hud, dialogo: dlg, pagina: pagina,
      alCompletarRonda: function () { completarRonda(); },
      alSinVidas: function () { sinVidas(); }
    });
    // partida retomada sin copihues: primero se recuperan
    if (e.vidas <= 0) setTimeout(sinVidas, 900);

    var terminado = false;
    function completarRonda() {
      if (terminado) return;
      e.rondasCompletas = e.rondasCompletas || {};
      e.rondasCompletas[n] = Math.max(e.rondasCompletas[n] || 0, ronda);
      if (ronda >= DDH.config.rondas.length) { completar(); return; }
      terminado = true;
      e.ronda = ronda + 1; e.progreso = 0;
      DDH.guardarPartida();
      hud.actualizar();
      DDH.sonar("exito");
      DDH.lanzarOnomatopeya(pagina, "¡RONDA!", { x: 50, y: 38, dura: 1500, combo: { fondo: "#8DBF5A", letra: "#FFF8E6" } });
      dlg.decir("¡Ronda " + ronda + " superada! Viene la ronda " + (ronda + 1) + ".", { pose: "celebrando" });
      setTimeout(function () { hud.sumarMonedas(10); }, 400);
      setTimeout(function () { DDH.ir("ronda", { etapa: n, ronda: ronda + 1, superada: true }); }, 1900);
    }
    function completar() {
      if (terminado) return;
      terminado = true;
      if (e.etapasCompletas.indexOf(n) === -1) e.etapasCompletas.push(n);
      e.progreso = hud.total; e.etapaEnCurso = null; e.ronda = 1;
      if (n < 3) e.etapa = n + 1;
      if (e.registro && e.registro["etapa" + n]) e.registro["etapa" + n].fin = new Date().toISOString();
      DDH.guardarPartida();
      // partida evaluada: el informe de esta etapa se guarda en el dispositivo y se envía de inmediato
      if (e.modo === "evaluada" && DDH.Envio) {
        var inf = DDH.Envio.encolarEtapa(e, n);
        if (inf && DDH.Envio.configurado()) DDH.Envio.enviar(inf.id);
      }
      hud.actualizar();
      DDH.sonar("exito");
      DDH.confeti(pagina, 40);
      DDH.lanzarOnomatopeya(pagina, "¡BACÁN!", { x: 50, y: 38, dura: 1700, combo: { fondo: "#F4C430", letra: "#C8312B" } });
      dlg.decir("¡Tres rondas superadas! Capítulo " + n + " terminado. " + (n < 3 ? "Volvamos al índice." : "¡Terminaste la revista!"), { pose: "celebrando" });
      setTimeout(function () { hud.sumarMonedas(25); }, 500);
      DDH.Recompensas.premioEtapa(n);
      setTimeout(function () { DDH.ir(n <= 2 ? "resultado" : "despedida", { etapa: n }); }, 3400);
    }

    var recuperando = false;
    function sinVidas() {
      // Oportunidad de recuperación: se riegan los copihues y se sigue en el mismo punto.
      // No reinicia la ronda ni modifica los resultados académicos.
      if (recuperando) return;
      recuperando = true;
      DDH.Recompensas.recuperar(function () {
        recuperando = false;
        hud.actualizar();
        if (juego && juego.reanudar) juego.reanudar();
        var h = DDH.humor("recuperacion");
        dlg.decir(h.texto, { pose: h.pose });
      });
    }

    return { limpiar: function () { if (juego) juego.destruir(); dlg.destruir(); } };
  });

  /* ---------------------------------------------------------
     RESULTADO DE LA ETAPA 1 · celebración y registro
     --------------------------------------------------------- */
  DDH.registrarEscena("resultado", function (pagina, datos) {
    var e = DDH.estado || DDH.continuarPartida();
    if (!e) { setTimeout(function () { DDH.ir("portada", {}, { sinAnimacion: true }); }, 0); return {}; }
    var n = datos.etapa === 2 ? 2 : 1;
    var et = DDH.config.etapas[n - 1];
    pagina.classList.add("resultado-pagina");
    var c = el("main", { class: "resultado" });
    c.appendChild(el("span", { class: "cartucho", text: "Capítulo " + n + " · " + et.titulo }));
    c.appendChild(el("h1", { class: "resultado-titulo", "data-foco": "", html: DDH.titular(["¡ETAPA", "SUPERADA!"], { relleno: "#F4C430", sombra: n === 1 ? "#C8312B" : "#2F6690", ancho: 560 }) }));
    var escena = el("div", { class: "resultado-escena vineta" });
    escena.innerHTML = DDH.Escenarios.svg(n === 1 ? "feria" : "paradero", { hora: "atardecer" });
    var don = el("div", { class: "resultado-don" });
    escena.appendChild(don);
    escena.appendChild(el("div", { class: "resultado-ono", html: DDH.onomatopeya(n === 1 ? "¡BACÁN!" : "¡SEÑOOOR!", { combo: { fondo: "#F4C430", letra: "#C8312B" }, giro: -8 }) }));
    c.appendChild(escena);
    var dp = DDH.DonPeiro.crear(don, { pose: "celebrando" });

    var t = el("div", { class: "resultado-tabla vineta" });
    var frase;
    if (n === 1) {
      var r = DDH.resumenPares(e) || { encontrados: 0, totalPares: 0, primerIntento: 0, segundoIntento: 0, posteriores: 0, errores: 0, totalAyudas: 0, ayudas: { pista: 0, descarte: 0, herradura: 0 }, tiempoMs: 0, porRonda: [] };
      t.innerHTML =
        "<h2>Tu registro de pares</h2>" +
        '<div class="res-datos">' +
        '<div class="res-dato"><b>' + r.encontrados + "/" + r.totalPares + "</b><span>parejas encontradas</span></div>" +
        '<div class="res-dato ok"><b>' + r.primerIntento + "</b><span>al primer intento</span></div>" +
        '<div class="res-dato medio"><b>' + r.segundoIntento + "</b><span>al segundo intento</span></div>" +
        '<div class="res-dato"><b>' + r.posteriores + "</b><span>en intentos posteriores</span></div>" +
        '<div class="res-dato mal"><b>' + r.errores + "</b><span>errores confirmados</span></div>" +
        '<div class="res-dato"><b>' + r.totalAyudas + "</b><span>ayudas (" + r.ayudas.pista + " pistas, " + r.ayudas.descarte + " tijeras, " + r.ayudas.herradura + " herraduras)</span></div>" +
        '<div class="res-dato ancho"><b>' + DDH.formatoTiempo(r.tiempoMs) + "</b><span>tiempo empleado</span></div></div>" +
        '<table class="res-rondas"><thead><tr><th>Ronda</th><th>Pares</th><th>1.er intento</th><th>Errores</th><th>Tiempo</th></tr></thead><tbody>' +
        r.porRonda.map(function (x) {
          return "<tr><td>" + x.ronda + " · " + DDH.config.rondas[x.ronda - 1].nivel.replace("Nivel ", "") + "</td><td>" + x.encontrados + "/" + x.pares + "</td><td>" + x.primerIntento + "</td><td>" + x.errores + "</td><td>" + DDH.formatoTiempo(x.tiempoMs) + "</td></tr>";
        }).join("") + "</tbody></table>";
      frase = r.errores === 0 ? "¡Ni un solo error! Usted es más refranero que yo, y eso que tengo un libro entero." :
        r.primerIntento >= r.encontrados * 0.7 ? "¡Qué manera de emparejar! La mayoría al primer intento. ¡Bacán!" :
        "¡Lo lograste! «El que la sigue, la consigue». Ahora vamos por los enredos del barrio.";
    } else {
      var q = DDH.resumenEnredos(e) || { total: 0, resueltas: 0, primerIntento: 0, segundoIntento: 0, falladas: 0, errores: 0, totalAyudas: 0, ayudas: { pista: 0, descarte: 0, herradura: 0 }, tiempoMs: 0, porRonda: [] };
      t.innerHTML =
        "<h2>Tu registro de enredos</h2>" +
        '<div class="res-datos">' +
        '<div class="res-dato"><b>' + (q.primerIntento + q.segundoIntento) + "/" + q.resueltas + "</b><span>historietas acertadas</span></div>" +
        '<div class="res-dato ok"><b>' + q.primerIntento + "</b><span>al primer intento</span></div>" +
        '<div class="res-dato medio"><b>' + q.segundoIntento + "</b><span>al segundo intento</span></div>" +
        '<div class="res-dato mal"><b>' + q.falladas + "</b><span>sin acertar</span></div>" +
        '<div class="res-dato mal"><b>' + q.errores + "</b><span>errores confirmados</span></div>" +
        '<div class="res-dato"><b>' + q.totalAyudas + "</b><span>ayudas (" + q.ayudas.pista + " pistas, " + q.ayudas.descarte + " tijeras, " + q.ayudas.herradura + " herraduras)</span></div>" +
        '<div class="res-dato ancho"><b>' + DDH.formatoTiempo(q.tiempoMs) + "</b><span>tiempo empleado</span></div></div>" +
        '<table class="res-rondas"><thead><tr><th>Ronda</th><th>Aciertos</th><th>1.er intento</th><th>Errores</th><th>Tiempo</th></tr></thead><tbody>' +
        q.porRonda.map(function (x) {
          return "<tr><td>" + x.ronda + " · " + DDH.config.rondas[x.ronda - 1].nivel.replace("Nivel ", "") + "</td><td>" + x.aciertos + "/" + x.total + "</td><td>" + x.primerIntento + "</td><td>" + x.errores + "</td><td>" + DDH.formatoTiempo(x.tiempoMs) + "</td></tr>";
        }).join("") + "</tbody></table>";
      frase = q.errores === 0 ? "¡Ni un enredo te pilló! Lees el barrio mejor que la vecina más copuchenta." :
        q.primerIntento >= q.resueltas * 0.6 ? "¡Buena lectura! Entendiste los enredos casi siempre a la primera." :
        "¡Terminaste! Algunos enredos estaban bien enredados, pero los desenredaste igual.";
    }
    c.appendChild(t);
    if (e.modo === "evaluada" && DDH.Envio) c.appendChild(DDH.Envio.panel(e, n));
    c.appendChild(el("div", { class: "resultado-desbloqueo" }, [el("span", { class: "sello-grande", text: "¡ETAPA " + (n + 1) + " DESBLOQUEADA!" })]));
    var bs = el("div", { class: "final-botones" });
    bs.appendChild(DDH.boton("Ir a la etapa " + (n + 1), { icono: "flecha", estilo: "amarillo", clase: "boton-grande", alClic: function () { e.etapa = n + 1; DDH.ir("portadilla", { etapa: n + 1 }); } }));
    bs.appendChild(DDH.boton("Volver al índice", { icono: "libro", alClic: function () { DDH.ir("indice", {}, { direccion: "atras" }); } }));
    c.appendChild(bs);
    pagina.appendChild(c);
    var globo = el("div", { class: "globo cola-abajo resultado-globo", text: frase });
    escena.appendChild(globo);
    setTimeout(function () { dp.pose("riendose"); dp.hablar(true); setTimeout(function () { dp.hablar(false); dp.pose("celebrando"); }, 2600); }, 1800);
    return {
      alMostrar: function () { DDH.confeti(pagina, 60); DDH.sonar("exito"); setTimeout(function () { DDH.confeti(pagina, 40); }, 900); },
      limpiar: function () { dp.destruir(); }
    };
  });

  /* ---------------------------------------------------------
     ÚLTIMA PÁGINA: "Continuará…"
     --------------------------------------------------------- */
  DDH.registrarEscena("final", function (pagina) {
    var e = DDH.estado || DDH.continuarPartida();
    if (!e) { setTimeout(function () { DDH.ir("portada", {}, { sinAnimacion: true }); }, 0); return {}; }
    pagina.classList.add("final-pagina");
    var c = el("main", { class: "final" });
    c.appendChild(el("h1", { class: "final-titulo", "data-foco": "", html: DDH.titular(["CONTINUARÁ…"], { relleno: "#F4C430", sombra: "#C8312B", ancho: 640 }) }));
    var don = el("div", { class: "final-don" });
    c.appendChild(don);
    var dp = DDH.DonPeiro.crear(don, { pose: "celebrando" });
    var resumen = el("div", { class: "final-resumen vineta" });
    resumen.innerHTML =
      "<h2>¡Revista completa" + (e.jugador && e.jugador.nombres ? ", " + DDH.esc(e.jugador.nombres.split(" ")[0]) : "") + "!</h2>" +
      '<div class="final-datos"><div>' + DDH.icono("moneda") + "<b>" + e.monedas + "</b><span>monedas</span></div>" +
      "<div>" + DDH.icono("copihue") + "<b>" + e.vidas + "</b><span>copihues</span></div>" +
      "<div>" + DDH.icono("estrella") + "<b>" + Object.keys(e.rondasCompletas || {}).reduce(function (t, k) { return t + (e.rondasCompletas[k] || 0); }, 0) + "/9</b><span>rondas</span></div></div>" +
      '<p class="final-nota">Tu nota (1,0 a 7,0) aparece en la pantalla de resultados.</p>';
    c.appendChild(resumen);
    var bs = el("div", { class: "final-botones" });
    bs.appendChild(DDH.boton("Volver a la portada", { icono: "libro", estilo: "amarillo", alClic: function () { DDH.ir("portada", {}, { direccion: "atras" }); } }));
    bs.appendChild(DDH.boton("Repasar el índice", { alClic: function () { DDH.ir("indice", {}, { direccion: "atras" }); } }));
    c.appendChild(bs);
    pagina.appendChild(c);
    return {
      alMostrar: function () { DDH.confeti(pagina, 50); DDH.sonar("exito"); },
      limpiar: function () { dp.destruir(); }
    };
  });
})();
;

/* ===== js/etapas/pares.js ===== */
/* =========================================================
   Del dicho al hecho · etapas/pares.js
   ETAPA 1 · LOS PARES DE DON PEIRO
   ---------------------------------------------------------
   Cada ronda = 2 tableros consecutivos de 4 pares
   (refrán ↔ significado). Mecánica:
   · Se voltea una tarjeta (ancla) y luego otra para leerlas.
   · Se puede devolver la segunda, explorar otra o soltar el ancla
     sin penalización.
   · Solo cuenta lo CONFIRMADO: 2 intentos confirmados por turno.
   · Acierto: ambas quedan visibles con sello.
   · Dos errores en el turno: se ocultan y se marchita un copihue.
   · Todo error confirmado queda registrado para la evaluación.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var el = DDH.el;

  /* Fase 5: un tablero por ronda (3, 3 y 2 pares) con tarjetas trampa:
     significados de otros refranes que no tienen pareja en la mesa. */
  var TABLEROS_POR_RONDA = 1, INTENTOS_POR_TURNO = 2;
  var FONDOS = ["feria", "cocina", "campo", "plaza", "caleta", "cerro", "liceo"];

  /* ---------- Familias de sentido que no deben compartir tablero ---------- */
  var VECINOS = [
    ["compania", "soledad"], ["bien_mal", "animo"], ["calma", "constancia"], ["madrugar", "calma"],
    ["interes", "adular"], ["dignidad", "amor"], ["credulo", "engano"], ["suavizar", "engano"],
    ["perdido", "ignorancia"], ["impaciencia", "impulsivo"], ["provocar", "impulsivo"],
    ["ultimo", "salir_mal"], ["no_intervenir", "oficio"], ["oficio", "cada_uno"], ["no_intervenir", "cada_uno"],
    ["exagerar", "consuelo"], ["esfuerzo", "arriesgar"], ["herencia", "costumbre"], ["ultimo", "atraso"]
  ];
  function compatibles(a, b) {
    if (a.grupo === b.grupo) return false;
    for (var i = 0; i < VECINOS.length; i++) {
      var v = VECINOS[i];
      if (v.indexOf(a.grupo) !== -1 && v.indexOf(b.grupo) !== -1) return false;
    }
    return true;
  }

  /* ---------- Selección de refranes para una ronda ---------- */
  function elegirRonda(ronda, az, e) {
    if (e && e.plan) {
      var pr = e.plan.pares[ronda - 1];
      return { seleccion: [pr.refranes.slice()], senuelos: [pr.senuelos.slice()] };
    }
    var PARES_POR_TABLERO = 4;
    var pool = DDH.REFRANES.filter(function (r) { return r.dificultad === ronda; });
    var previa = DDH.cargar("hist_pares_prev", []);
    var frescos = pool.filter(function (r) { return previa.indexOf(r.id) === -1; });
    var repetibles = pool.filter(function (r) { return previa.indexOf(r.id) !== -1; });
    var total = PARES_POR_TABLERO * TABLEROS_POR_RONDA;
    for (var intento = 0; intento < 80; intento++) {
      var candidatos = az.mezclar(frescos).concat(intento > 40 ? az.mezclar(repetibles) : []);
      var tableros = [[], []], grupos = {};
      for (var i = 0; i < candidatos.length; i++) {
        var r = candidatos[i];
        if (grupos[r.grupo]) continue;
        var t = tableros[0].length < PARES_POR_TABLERO ? 0 : 1;
        if (tableros[t].length >= PARES_POR_TABLERO) break;
        if (!tableros[t].every(function (x) { return compatibles(x, r); })) continue;
        tableros[t].push(r); grupos[r.grupo] = true;
      }
      if (tableros[0].length + tableros[1].length === total) {
        var ids = tableros.map(function (tb) { return tb.map(function (r) { return r.id; }); });
        var usados = DDH.cargar("hist_pares_actual", []);
        DDH.guardar("hist_pares_actual", usados.concat(ids[0], ids[1]));
        return ids;
      }
    }
    // Respaldo (no debería ocurrir con el banco actual)
    var m = az.mezclar(pool).slice(0, total).map(function (r) { return r.id; });
    return [m.slice(0, 4), m.slice(4, 8)];
  }

  /* ---------- Registro académico ---------- */
  function registro(e) {
    e.registro = e.registro || {};
    if (!e.registro.etapa1) {
      e.registro.etapa1 = {
        inicio: new Date().toISOString(), fin: null, tiempoMs: 0,
        rondas: {}, pares: {}, turnos: 0, turnosAgotados: 0, errores: 0,
        ayudas: { pista: 0, descarte: 0, herradura: 0 }, confusiones: [], reintentos: 0
      };
    }
    return e.registro.etapa1;
  }
  DDH.resumenPares = function (e) {
    var R = (e.registro || {}).etapa1;
    if (!R) return null;
    var lista = Object.keys(R.pares).map(function (k) { return R.pares[k]; });
    var enc = lista.filter(function (p) { return p.encontrado; });
    return {
      totalPares: lista.length,
      encontrados: enc.length,
      primerIntento: enc.filter(function (p) { return p.intentoAcierto === 1; }).length,
      segundoIntento: enc.filter(function (p) { return p.intentoAcierto === 2; }).length,
      posteriores: enc.filter(function (p) { return p.intentoAcierto >= 3; }).length,
      errores: R.errores,
      turnos: R.turnos,
      turnosAgotados: R.turnosAgotados,
      ayudas: R.ayudas,
      totalAyudas: R.ayudas.pista + R.ayudas.descarte + R.ayudas.herradura,
      tiempoMs: R.tiempoMs,
      porRonda: [1, 2, 3].map(function (r) {
        var l = lista.filter(function (p) { return p.ronda === r; });
        return { ronda: r, pares: l.length, encontrados: l.filter(function (p) { return p.encontrado; }).length,
                 primerIntento: l.filter(function (p) { return p.intentoAcierto === 1; }).length,
                 errores: l.reduce(function (t, p) { return t + p.errores; }, 0),
                 tiempoMs: (R.rondas[r] || {}).tiempoMs || 0 };
      })
    };
  };
  DDH.formatoTiempo = function (ms) {
    var s = Math.round((ms || 0) / 1000), m = Math.floor(s / 60);
    return m + " min " + String(s % 60).padStart(2, "0") + " s";
  };

  /* ---------- Frases de Don Peiro ---------- */
  var F = {
    inicio: [
      "Barajé las tarjetas con mis propias manos. ¡Toca una para darla vuelta!",
      "Mesa servida: cuatro refranes y cuatro significados. ¡A emparejarlos!",
      "Ojo, que estas tarjetas son más mañosas que gato de campo. Da vuelta la primera.",
      "Aquí están, boca abajo y calladitas. Elige una para empezar."
    ],
    primera: [
      "Bien. Ahora busca su pareja: mirar otras tarjetas no cuesta nada.",
      "Puedes dar vuelta otras para leerlas. Explorar es gratis, como el pan amasado de mi comadre.",
      "Esa es tu tarjeta elegida. Busca la que le corresponde.",
      "Muy bien. Ahora, a buscarle su media naranja."
    ],
    segunda: [
      "Lee las dos con calma. Si te convencen, confirma. Si no, devuelve la segunda.",
      "¿Pareja o no pareja? Esa es la cuestión. Tú decides cuándo confirmar.",
      "Tómate tu tiempo: nadie te apura. «Vísteme despacio, que voy apurado».",
      "Mmm… ¿se llevarán bien estas dos? Confirma solo si estás seguro."
    ],
    mismoTipo: [
      "¡Epa! Esas dos son del mismo tipo. Junta un refrán con un significado.",
      "Dos del mismo bando no hacen pareja. Busca una tarjeta del otro color."
    ],
    acierto: [
      "¡Bacán! Esos dos se conocían de toda la vida.",
      "¡Eso! Más juntos que el pan con palta.",
      "¡Al pelo! Se nota que leíste con calma.",
      "¡Sello puesto! Ni el notario lo hace tan rápido.",
      "¡Como anillo al dedo! Así se hace.",
      "¡Pa' la foto! Pareja perfecta."
    ],
    error1: [
      "Nones. Esos dos no se llevan ni en pintura. Te queda un intento en este turno.",
      "¡Plop! No era su media naranja. Te queda otro intento.",
      "Casi, casi… pero no. Lee de nuevo y prueba otra vez: te queda un intento.",
      "Mmm, no calzan. Respira hondo, que todavía tienes un intento."
    ],
    agotado: [
      "Se acabaron los intentos de este turno. Las tarjetas se esconden… ¡pero quedan en el mismo lugar! Memorízalas.",
      "Uf, esta vez no resultó. Las tarjetas vuelven a su sitio. «El que la sigue, la consigue».",
      "Dos intentos y nada. No te achaques: «No hay mal que por bien no venga»."
    ],
    soltar: [
      "Buena idea: si no la encuentras, prueba con otra. «No hay que ahogarse en un vaso de agua».",
      "Está bien, la dejamos para después. Elige otra tarjeta.",
      "Cambio de búsqueda. ¡Eso también es estrategia!"
    ],
    devolver: [
      "Devuelta a su lugar. Prueba con otra.",
      "Bueno, esa no era. Sigue buscando, sin costo."
    ],
    hecha: ["Esa ya encontró su pareja. Busca entre las que siguen boca abajo."],
    inactivo: [
      "¿Te quedaste pegado como loro en el alambre? Toca cualquier tarjeta: mirar es gratis.",
      "Psst… aquí sigo. Da vuelta una tarjeta cuando quieras.",
      "No te duermas, que ya sabes lo que le pasa al camarón…"
    ],
    tablero: [
      "¡Tablero limpio! Vamos por el segundo de esta ronda.",
      "¡Primer tablero listo! Ahora, otra mesa y otras tarjetas."
    ],
    ayudaSinCarta: "Primero da vuelta una tarjeta y después te ayudo. ¡No soy adivino!",
    tijerasSin: "No queda ninguna tarjeta que pueda descartar en este turno."
  };

  /* =======================================================
     MONTAJE DEL JUEGO
     ======================================================= */
  function montar(contenedor, ctx) {
    var e = ctx.estado, ronda = ctx.ronda, hud = ctx.hud, dlg = ctx.dialogo;
    var R = registro(e);
    R.rondas[ronda] = R.rondas[ronda] || { inicio: new Date().toISOString(), fin: null, tiempoMs: 0, tableros: [] };
    var az = new DDH.Azar(e.semilla + ronda * 101 + (R.reintentos || 0) * 7);

    // Estado persistente de la ronda (permite "Continuar partida")
    var J = e.juego1;
    if (!J || J.ronda !== ronda) {
      var elegidos = elegirRonda(ronda, az, e);
      var sel = elegidos.seleccion, sen = elegidos.senuelos;
      J = e.juego1 = {
        ronda: ronda, tablero: 0, seleccion: sel, senuelos: sen,
        orden: sel.map(function (ids, t) { return az.mezclar(ids.map(function (id) { return id + ":r"; }).concat(ids.map(function (id) { return id + ":s"; })).concat((sen[t] || []).map(function (id) { return id + ":s"; }))); }),
        mesas: az.varios(DDH.Mesa.mesas.map(function (m) { return m.clave; }), 2),
        reversos: az.varios(DDH.Mesa.reversos.map(function (r) { return r.clave; }), 2),
        fondos: az.varios(FONDOS, 2),
        objetos: [az.varios(DDH.Mesa.claveObjetos, 2), az.varios(DDH.Mesa.claveObjetos, 2)],
        encontrados: [], intentos: {}
      };
    }
    DDH.guardarPartida();

    var raiz = el("section", { class: "juego-pares", "aria-label": "Los pares de Don Peiro" });
    contenedor.appendChild(raiz);

    var cartas = {};        // key -> { key, id, tipo, el }
    var ancla = null, segunda = null, intentosTurno = 0;
    var bloqueo = false, vivo = true, timers = [];
    var tInactivo = 0, tReloj = 0, celebrando = false;

    function later(fn, ms) { var t = setTimeout(function () { if (vivo) fn(); }, ms); timers.push(t); return t; }
    function decir(lista, pose) { dlg.decir(Array.isArray(lista) ? DDH.azar.uno(lista) : lista, { pose: pose }); }

    /* ---------- Reloj de tiempo activo ---------- */
    function tic() {
      if (!vivo) return;
      var modal = DDH.$("#capa-modal");
      if (document.visibilityState === "visible" && (!modal || modal.hidden) && !celebrando) {
        R.tiempoMs += 1000;
        R.rondas[ronda].tiempoMs += 1000;
        var tb = R.rondas[ronda].tableros[J.tablero];
        if (tb) tb.tiempoMs = (tb.tiempoMs || 0) + 1000;
        if (R.tiempoMs % 5000 === 0) DDH.guardarPartida();
      }
      tReloj = setTimeout(tic, 1000);
    }

    function reiniciarInactividad() {
      clearTimeout(tInactivo);
      tInactivo = setTimeout(function () { if (vivo && !ancla && !celebrando) decir(F.inactivo, "pensando"); }, 32000);
    }

    /* ---------- Construcción de un tablero ---------- */
    var mesa, tablero, cabecera, jugada;

    function construirTablero(animar) {
      raiz.innerHTML = "";
      cartas = {}; ancla = segunda = null; intentosTurno = 0;
      var t = J.tablero;
      var ids = J.seleccion[t];
      var reverso = DDH.Mesa.reversos.filter(function (r) { return r.clave === J.reversos[t]; })[0] || DDH.Mesa.reversos[0];
      var mesaInfo = DDH.Mesa.mesas.filter(function (m) { return m.clave === J.mesas[t]; })[0] || DDH.Mesa.mesas[0];

      // registro del tablero
      var rt = R.rondas[ronda].tableros;
      if (!rt[t]) rt[t] = { n: t + 1, pares: ids.slice(), senuelos: ((J.senuelos || [])[t] || []).slice(), mesa: mesaInfo.clave, reverso: reverso.clave, inicio: new Date().toISOString(), fin: null, tiempoMs: 0 };
      ids.forEach(function (id) {
        var ref = DDH.refranPorId(id);
        if (!R.pares[id]) R.pares[id] = { id: id, texto: ref.texto, significado: ref.significado, dificultad: ref.dificultad, ronda: ronda, tablero: t + 1, encontrado: false, errores: 0, intentoAcierto: null, asistido: false, ayudas: 0, tiempoMs: null, intentos: [] };
      });

      // fondo y cabecera
      raiz.appendChild(el("div", { class: "jp-fondo", html: DDH.Escenarios.svg(J.fondos[t], { hora: DDH.Escenarios.horas[(ronda + t) % 3], azar: new DDH.Azar(e.semilla + t + ronda * 13) }) }));
      cabecera = el("div", { class: "jp-cabecera" }, [
        el("span", { class: "cartucho jp-cartucho", text: "Ronda " + ronda + " · " + ids.length + " pares y " + ((J.senuelos || [])[t] || []).length + " tarjetas trampa" }),
        el("span", { class: "jp-mesa-nombre", text: mesaInfo.nombre + " · reverso «" + reverso.nombre.toLowerCase() + "»" })
      ]);
      raiz.appendChild(cabecera);

      // mesa
      mesa = el("div", { class: "jp-mesa mesa-" + mesaInfo.clave });
      (J.objetos[t] || []).forEach(function (o, i) {
        mesa.appendChild(el("div", { class: "jp-objeto jp-objeto-" + i, "aria-hidden": "true", html: DDH.Mesa.objetos[o] }));
      });
      tablero = el("div", { class: "jp-tablero n" + J.orden[t].length, role: "grid", "aria-label": "Tablero de tarjetas" });
      var senT = (J.senuelos || [])[t] || [];
      J.orden[t].forEach(function (key, i) {
        var p = key.split(":"), id = p[0], tipo = p[1] === "r" ? "refran" : "significado";
        var ref = DDH.refranPorId(id);
        var btn = el("button", { type: "button", class: "tarjeta tj-" + tipo + (animar ? " reparte" : ""), "data-key": key, "aria-label": "Tarjeta boca abajo" });
        btn.style.setProperty("--i", i);
        var giro = el("span", { class: "tj-giro" });
        giro.appendChild(el("span", { class: "tj-reverso", html: reverso.svg }));
        var cara = el("span", { class: "tj-cara" }, [
          el("span", { class: "tj-etiqueta", text: tipo === "refran" ? "Refrán" : "Significado" }),
          el("span", { class: "tj-texto", text: tipo === "refran" ? "«" + ref.texto + "»" : ref.significado })
        ]);
        giro.appendChild(cara);
        btn.appendChild(giro);
        btn.addEventListener("click", function () { tocar(key); });
        tablero.appendChild(btn);
        cartas[key] = { key: key, id: id, tipo: tipo, el: btn, texto: tipo === "refran" ? ref.texto : ref.significado, senuelo: senT.indexOf(id) !== -1 };
      });
      mesa.appendChild(tablero);
      raiz.appendChild(mesa);

      // barra de jugada
      jugada = el("div", { class: "jp-jugada", role: "region", "aria-label": "Tu jugada" });
      raiz.appendChild(jugada);

      // restaurar pares ya encontrados (continuar partida)
      ids.forEach(function (id) {
        if (J.encontrados.indexOf(id) !== -1) { marcarHecha(id, false); }
      });
      (J.trampas || []).forEach(function (k) { revelarUno(k); });
      if (animar) { DDH.sonar("barajar"); later(function () { DDH.$$(".tarjeta.reparte", tablero).forEach(function (c) { c.classList.remove("reparte"); }); }, 1400); }
      later(ajustarTextos, 60);
      actualizarJugada();
      if (DDH.docente) panelDocente();
    }

    /* ---------- Ajuste del texto para que quepa en la tarjeta ---------- */
    function ajustarTextos() {
      DDH.$$(".tj-cara", tablero).forEach(function (cara) {
        var txt = cara.querySelector(".tj-texto");
        txt.style.fontSize = "";
        var tam = parseFloat(getComputedStyle(txt).fontSize), n = 0;
        while (cara.scrollHeight > cara.clientHeight + 1 && tam > 11 && n++ < 12) { tam -= 0.7; txt.style.fontSize = tam + "px"; }
      });
    }
    window.addEventListener("resize", ajustarTextos);

    /* ---------- Estados visuales ---------- */
    function mostrar(key) {
      var c = cartas[key]; if (!c) return;
      c.el.classList.add("visible");
      c.el.setAttribute("aria-label", (c.tipo === "refran" ? "Refrán: " : "Significado: ") + c.texto);
      DDH.sonar("carta");
    }
    function ocultar(key) {
      var c = cartas[key]; if (!c || c.el.classList.contains("hecha")) return;
      c.el.classList.remove("visible", "ancla", "segunda", "mal");
      c.el.setAttribute("aria-label", "Tarjeta boca abajo");
      var s = c.el.querySelector(".tj-sello.mal"); if (s) s.remove();
    }
    function limpiarDescartes() { DDH.$$(".tarjeta.descartada", tablero).forEach(function (t) { t.classList.remove("descartada"); var b = t.querySelector(".tj-tijera"); if (b) b.remove(); }); }
    function sello(key, ok) {
      var c = cartas[key]; if (!c) return;
      var s = el("span", { class: "tj-sello " + (ok ? "ok" : "mal"), "aria-hidden": "true", text: ok ? "¡PAR!" : "¡NO!" });
      c.el.querySelector(".tj-cara").appendChild(s);
    }
    function marcarHecha(id, animar) {
      [id + ":r", id + ":s"].forEach(function (k) {
        var c = cartas[k]; if (!c) return;
        c.el.classList.add("visible", "hecha");
        c.el.classList.remove("ancla", "segunda", "descartada");
        c.el.setAttribute("aria-label", (c.tipo === "refran" ? "Refrán emparejado: " : "Significado emparejado: ") + c.texto);
        if (!c.el.querySelector(".tj-sello.ok")) sello(k, true);
        if (!animar) c.el.classList.add("sin-anim");
      });
    }

    /* ---------- Tarjetas trampa (significados sin pareja) ---------- */
    function revelarUno(key) {
      var c = cartas[key]; if (!c) return;
      c.el.classList.add("visible", "senuelo", "hecha");
      c.el.classList.remove("ancla", "segunda", "descartada", "mal");
      c.el.setAttribute("aria-label", "Tarjeta trampa, sin pareja: " + c.texto);
      if (!c.el.querySelector(".tj-sello.trampa")) c.el.querySelector(".tj-cara").appendChild(el("span", { class: "tj-sello trampa", "aria-hidden": "true", text: "¡TRAMPA!" }));
      var s = c.el.querySelector(".tj-sello.mal"); if (s) s.remove();
    }
    function revelarSenuelos() { Object.keys(cartas).forEach(function (k) { if (cartas[k].senuelo) revelarUno(k); }); }

    /* ---------- Barra de jugada (estado + botones) ---------- */
    function fichas() {
      var s = '<span class="jp-intentos" aria-label="Intentos confirmados disponibles en este turno: ' + (INTENTOS_POR_TURNO - intentosTurno) + '">';
      for (var i = 0; i < INTENTOS_POR_TURNO; i++) s += '<i class="' + (i < INTENTOS_POR_TURNO - intentosTurno ? "disp" : "usado") + '"></i>';
      return s + "</span>";
    }
    function actualizarJugada() {
      if (!jugada) return;
      jugada.innerHTML = "";
      var estado = el("p", { class: "jp-estado" });
      var botones = el("div", { class: "jp-botones" });
      if (!ancla) {
        estado.innerHTML = "Toca una tarjeta para darla vuelta.";
      } else if (!segunda) {
        estado.innerHTML = "Busca la pareja de la tarjeta marcada. " + fichas();
        botones.appendChild(DDH.boton("Soltar tarjeta", { clase: "jp-b", alClic: soltar }));
      } else {
        var a = cartas[ancla], b = cartas[segunda];
        if (a.tipo === b.tipo) {
          estado.innerHTML = "Las dos son " + (a.tipo === "refran" ? "refranes" : "significados") + ". Une un refrán con un significado.";
          botones.appendChild(DDH.boton("Devolver la 2.ª", { clase: "jp-b", alClic: devolver, etiqueta: "Devolver la segunda tarjeta" }));
        } else {
          estado.innerHTML = "¿Son pareja? Confirma solo si estás seguro. " + fichas();
          botones.appendChild(DDH.boton("¡Son pareja!", { icono: "estrella", estilo: "amarillo", clase: "jp-b jp-confirmar", alClic: confirmar, etiqueta: "Confirmar: son pareja" }));
          botones.appendChild(DDH.boton("Devolver la 2.ª", { clase: "jp-b", alClic: devolver, etiqueta: "Devolver la segunda tarjeta" }));
        }
        botones.appendChild(DDH.boton("Soltar", { clase: "jp-b jp-soltar", alClic: soltar, etiqueta: "Soltar ambas tarjetas y buscar otra pareja" }));
      }
      jugada.appendChild(estado);
      jugada.appendChild(botones);
      if (bloqueo) DDH.$$("button", jugada).forEach(function (b) { b.disabled = true; });
    }

    /* ---------- Interacción ---------- */
    function tocar(key) {
      if (bloqueo || celebrando || !vivo) return;
      reiniciarInactividad();
      var c = cartas[key];
      if (!c) return;
      if (c.el.classList.contains("hecha")) { decir(c.senuelo ? "Esa es una tarjeta trampa: no tiene pareja en esta mesa." : F.hecha, "senalando"); return; }
      if (!ancla) {
        ancla = key;
        intentosTurno = J.intentos[key] || 0;
        R.turnos++;
        mostrar(key);
        c.el.classList.add("ancla");
        if (DDH.azar.num() < 0.45) decir(F.primera, "explicando");
      } else if (key === ancla) {
        soltar();
        return;
      } else if (key === segunda) {
        devolver();
        return;
      } else {
        if (segunda) ocultar(segunda);
        segunda = key;
        mostrar(key);
        c.el.classList.add("segunda");
        if (cartas[ancla].tipo === c.tipo) decir(F.mismoTipo, "sorprendido");
        else if (DDH.azar.num() < 0.35) decir(F.segunda, "pensando");
      }
      actualizarJugada();
    }

    function devolver() {
      if (bloqueo || !segunda) return;
      ocultar(segunda); segunda = null;
      DDH.sonar("papel");
      if (DDH.azar.num() < 0.4) decir(F.devolver, "explicando");
      actualizarJugada();
    }

    function soltar() {
      if (bloqueo || !ancla) return;
      if (segunda) ocultar(segunda);
      ocultar(ancla);
      J.intentos[ancla] = intentosTurno;   // los intentos usados quedan anotados en esa tarjeta
      ancla = segunda = null; intentosTurno = 0;
      limpiarDescartes();
      DDH.sonar("papel");
      decir(F.soltar, "aconsejando");
      DDH.guardarPartida();
      actualizarJugada();
    }

    function idPar(key) { return cartas[key] ? cartas[key].id : null; }

    function confirmar() {
      if (bloqueo || !ancla || !segunda) return;
      var a = cartas[ancla], b = cartas[segunda];
      if (a.tipo === b.tipo) return;
      bloqueo = true;
      actualizarJugada();
      // La pareja evaluada es la del REFRÁN de la jugada: confirmar «refrán X ↔ significado Y»
      // es un intento de interpretar el refrán X (sirve también para las tarjetas trampa).
      var cartaRef = a.tipo === "refran" ? a : b, cartaSig = a.tipo === "refran" ? b : a;
      var buscado = cartaRef.id;
      var reg = R.pares[buscado];
      if (reg.intentos.length < 2) reg.intentos.push({ significado: cartaSig.id, ok: a.id === b.id });

      if (a.id === b.id) {
        // ---------- ACIERTO ----------
        reg.encontrado = true;
        reg.intentoAcierto = reg.errores + 1;
        DDH.Recompensas.alResolver(reg.errores === 0 ? 1 : reg.errores === 1 ? 2 : 0, false);
        reg.tiempoMs = R.rondas[ronda].tableros[J.tablero].tiempoMs;
        J.encontrados.push(a.id);
        delete J.intentos[ancla];
        marcarHecha(a.id, true);
        DDH.sonar("sello");
        later(function () { DDH.sonar("exito"); }, 220);
        var premio = reg.intentoAcierto === 1 ? 10 : reg.intentoAcierto === 2 ? 6 : 3;
        hud.sumarMonedas(premio);
        e.progreso = J.encontrados.length;
        hud.fijarProgreso(e.progreso);
        DDH.lanzarOnomatopeya(ctx.pagina, DDH.azar.uno(["¡PAR!", "¡ESO!", "¡BACÁN!", "¡AL PELO!"]), { x: 50, y: 42, combo: { fondo: "#8DBF5A", letra: "#FFF8E6" } });
        decir(F.acierto, DDH.azar.uno(["celebrando", "riendose"]));
        ancla = segunda = null; intentosTurno = 0;
        limpiarDescartes();
        DDH.guardarPartida();
        actualizarJugada();
        later(function () {
          bloqueo = false;
          actualizarJugada();
          revisarTablero();
        }, 750);
        return;
      }

      // ---------- ERROR CONFIRMADO ----------
      reg.errores++;
      R.errores++;
      R.confusiones.push({ buscado: buscado, elegido: cartaSig.id, senuelo: !!cartaSig.senuelo, ronda: ronda, tablero: J.tablero + 1, ancla: a.tipo });
      DDH.Recompensas.romperRacha();
      intentosTurno++;
      J.intentos[ancla] = intentosTurno;
      sello(ancla, false); sello(segunda, false);
      a.el.classList.add("mal"); b.el.classList.add("mal");
      DDH.sonar("sello_mal");
      DDH.guardarPartida();

      if (intentosTurno < INTENTOS_POR_TURNO) {
        decir(F.error1, "preocupado");
        later(function () {
          ocultar(segunda); segunda = null;
          cartas[ancla].el.classList.remove("mal");
          var s = cartas[ancla].el.querySelector(".tj-sello.mal"); if (s) s.remove();
          bloqueo = false;
          actualizarJugada();
        }, 1300);
        return;
      }

      // Turno agotado
      R.turnosAgotados++;
      later(function () {
        ocultar(segunda); ocultar(ancla);
        J.intentos[ancla] = 0;
        ancla = segunda = null; intentosTurno = 0;
        limpiarDescartes();
        var quedan = e.vidas;
        if (e.protegido) {
          e.protegido = false; e.herraduraSalvo = (e.herraduraSalvo || 0) + 1;
          DDH.lanzarOnomatopeya(ctx.pagina, "¡UF!", { x: 50, y: 40, combo: { fondo: "#7FB3D5", letra: "#FFF8E6" } });
          dlg.decir("Se acabaron los intentos, pero la herradura salvó tu copihue. ¡Suerte de la buena!", { pose: "sorprendido" });
        } else {
          quedan = hud.perderVida();
          DDH.lanzarOnomatopeya(ctx.pagina, "¡PLOP!", { x: 50, y: 40, combo: { fondo: "#FFF8E6", letra: "#C8312B" } });
          decir(F.agotado, "preocupado");
        }
        DDH.guardarPartida();
        if (quedan <= 0) { actualizarJugada(); later(ctx.alSinVidas, 900); return; }   // bloqueado hasta la ventana «¡Plop!»
        bloqueo = false;
        actualizarJugada();
      }, 1500);
    }

    /* ---------- Fin de tablero / ronda ---------- */
    function revisarTablero() {
      var ids = J.seleccion[J.tablero];
      var listos = ids.every(function (id) { return J.encontrados.indexOf(id) !== -1; });
      if (!listos) return;
      celebrando = true;
      R.rondas[ronda].tableros[J.tablero].fin = new Date().toISOString();
      revelarSenuelos(true);
      DDH.confeti(ctx.pagina, 34);
      DDH.sonar("exito");
      if (J.tablero < TABLEROS_POR_RONDA - 1) {
        decir(F.tablero, "celebrando");
        var aviso = el("div", { class: "jp-aviso", role: "status" }, [
          el("div", { class: "jp-aviso-ono", html: DDH.onomatopeya("¡LISTO!", { combo: { fondo: "#F4C430", letra: "#C8312B" }, giro: -6 }) }),
          el("p", { text: "¡Tablero " + (J.tablero + 1) + " completo!" })
        ]);
        var sig = DDH.boton("Siguiente tablero", { icono: "flecha", estilo: "amarillo", clase: "boton-grande", alClic: function () {
          J.tablero++;
          DDH.guardarPartida();
          celebrando = false;
          DDH.sonar("pagina");
          construirTablero(true);
          decir(F.inicio, "explicando");
        } });
        aviso.appendChild(sig);
        later(function () { mesa.appendChild(aviso); sig.focus(); }, 700);
      } else {
        R.rondas[ronda].fin = new Date().toISOString();
        DDH.guardarPartida();
        later(function () { ctx.alCompletarRonda(); }, 900);
      }
    }

    /* ---------- Ayudas ---------- */
    function usarAyuda(a) {
      if (celebrando) return false;
      var visible = ancla ? cartas[ancla] : null;
      if (a.clave === "pista") {
        if (!visible) { dlg.decir(F.ayudaSinCarta, { pose: "sorprendido" }); return false; }
        var ref = DDH.refranPorId(visible.id);
        R.ayudas.pista++;
        if (visible.senuelo) {
          dlg.decir("Pista: lee este significado con calma y busca un refrán cuya imagen diga lo mismo. Recuerda que en la mesa hay tarjetas trampa.", { pose: "aconsejando" });
        } else {
          R.pares[visible.id].ayudas++;
          dlg.decir("Pista: " + ref.pista, { pose: "aconsejando" });
        }
        DDH.guardarPartida();
        return true;
      }
      if (a.clave === "descarte") {
        if (!visible) { dlg.decir(F.ayudaSinCarta, { pose: "sorprendido" }); return false; }
        var opuesto = visible.tipo === "refran" ? "significado" : "refran";
        var candidatas = Object.keys(cartas).map(function (k) { return cartas[k]; }).filter(function (c) {
          return c.tipo === opuesto && c.id !== visible.id && !c.el.classList.contains("hecha") && !c.el.classList.contains("descartada") && c.key !== segunda;
        });
        // nunca deja una sola candidata: eso sería entregar la respuesta
        if (candidatas.length < 2 || visible.senuelo) { dlg.decir(F.tijerasSin, { pose: "preocupado" }); return false; }
        var x = DDH.azar.uno(candidatas);
        x.el.classList.add("descartada");
        x.el.querySelector(".tj-reverso").appendChild(el("span", { class: "tj-tijera", "aria-hidden": "true", html: DDH.icono("descarte") }));
        x.el.setAttribute("aria-label", "Tarjeta descartada: no es la pareja de tu tarjeta elegida");
        R.ayudas.descarte++; if (R.pares[visible.id]) R.pares[visible.id].ayudas++;
        DDH.sonar("papel");
        DDH.lanzarOnomatopeya(ctx.pagina, "¡ZAS!", { x: 50, y: 45 });
        dlg.decir("¡Zas! La tarjeta marcada con tijeras NO es la pareja de la que elegiste.", { pose: "senalando" });
        DDH.guardarPartida();
        return true;
      }
      if (a.clave === "herradura") {
        if (e.protegido) { dlg.decir("Ya tienes una herradura puesta. ¡No seas tan supersticioso!", { pose: "riendose" }); return false; }
        e.protegido = true; R.ayudas.herradura++;
        dlg.decir("¡La herradura de la suerte! Si se te agota un turno, no se marchitará tu copihue.", { pose: "celebrando" });
        DDH.guardarPartida();
        return true;
      }
      if (a.clave === "comodin") {
        if (!visible) { dlg.decir("Primero da vuelta la tarjeta que te tiene complicado y después abro el Refranero.", { pose: "sorprendido" }); return false; }
        if (bloqueo) return false;
        R.ayudas.comodin = (R.ayudas.comodin || 0) + 1;
        if (visible.senuelo) {
          // la tarjeta no tiene pareja: se marca como trampa (no corresponde a ningún desafío evaluado)
          ocultar(ancla); if (segunda) ocultar(segunda);
          ancla = segunda = null; intentosTurno = 0;
          revelarUno(visible.key);
          J.trampas = (J.trampas || []).concat([visible.key]);
          dlg.decir("Abrí el Refranero: esa tarjeta era una trampa, ¡no tiene pareja en esta mesa!", { pose: "senalando" });
          DDH.guardarPartida(); actualizarJugada();
          return true;
        }
        var regC = R.pares[visible.id];
        regC.asistido = true; regC.encontrado = true; regC.intentoAcierto = regC.errores + 1; regC.ayudas++;
        regC.tiempoMs = R.rondas[ronda].tableros[J.tablero].tiempoMs;
        if (segunda) ocultar(segunda);
        J.encontrados.push(visible.id);
        delete J.intentos[ancla];
        marcarHecha(visible.id, true);
        DDH.Recompensas.alResolver(0, true);
        ancla = segunda = null; intentosTurno = 0;
        limpiarDescartes();
        e.progreso = J.encontrados.length; hud.fijarProgreso(e.progreso);
        DDH.sonar("pagina");
        dlg.decir("Abrí el Refranero: «" + DDH.refranPorId(visible.id).texto + "» significa: " + DDH.refranPorId(visible.id).significado + " Esta pareja queda como resuelta con ayuda.", { pose: "explicando" });
        DDH.guardarPartida(); actualizarJugada();
        later(revisarTablero, 900);
        return true;
      }
      return false;
    }

    /* ---------- Herramientas docentes (#docente en la dirección) ---------- */
    function panelDocente() {
      var p = el("div", { class: "jp-docente" }, [el("strong", { text: "Docente: " })]);
      p.appendChild(DDH.boton("Ver soluciones (3 s)", { clase: "jp-b", alClic: function () {
        J.seleccion[J.tablero].forEach(function (id, n) {
          [id + ":r", id + ":s"].forEach(function (k) { var c = cartas[k]; if (c) c.el.setAttribute("data-sol", String(n + 1)); });
        });
        tablero.classList.add("ver-sol");
        later(function () { tablero.classList.remove("ver-sol"); }, 3000);
      } }));
      p.appendChild(DDH.boton("Resolver tablero", { clase: "jp-b", alClic: function () {
        var ids = J.seleccion[J.tablero].filter(function (id) { return J.encontrados.indexOf(id) === -1; });
        (function sig() {
          if (!ids.length || !vivo) return;
          var id = ids.shift();
          if (ancla) { soltar(); }
          tocar(id + ":r"); tocar(id + ":s");
          later(function () { confirmar(); later(sig, 900); }, 250);
        })();
      } }));
      raiz.appendChild(p);
    }

    /* ---------- La barra de jugada se ubica justo sobre el diálogo ---------- */
    var ro = null;
    function medirDialogo() { if (dlg.elemento) ctx.pagina.style.setProperty("--alto-dialogo", (dlg.elemento.offsetHeight - 6) + "px"); }
    if (window.ResizeObserver) { ro = new ResizeObserver(medirDialogo); ro.observe(dlg.elemento); }
    medirDialogo();

    /* ---------- Arranque ---------- */
    construirTablero(true);
    e.progreso = J.encontrados.length;
    hud.fijarProgreso(e.progreso);
    var primeraVez = !J.encontrados.length && J.tablero === 0;
    dlg.decir(primeraVez ? [
      { texto: "Ronda " + ronda + ": " + J.seleccion[0].length + " pares y algunas tarjetas trampa sin pareja. Explorar es gratis; solo cuenta lo que confirmas.", pose: "explicando" },
      { texto: "Tienes dos intentos confirmados por turno. " + DDH.azar.uno(F.inicio), pose: "senalando" }
    ] : [{ texto: "¡Seguimos donde quedamos! Ronda " + ronda + ".", pose: "saludando" }]);
    reiniciarInactividad();
    tic();

    return {
      usarAyuda: usarAyuda,
      reanudar: function () { bloqueo = false; actualizarJugada(); },
      destruir: function () {
        vivo = false;
        timers.forEach(clearTimeout); clearTimeout(tInactivo); clearTimeout(tReloj);
        window.removeEventListener("resize", ajustarTextos);
        if (ro) ro.disconnect();
      },
      reiniciarRonda: function () {
        // tras perder los tres copihues: misma ronda, tarjetas redistribuidas
        R.reintentos = (R.reintentos || 0) + 1;
        var az2 = new DDH.Azar(e.semilla + ronda * 101 + R.reintentos * 7);
        J.tablero = 0; J.encontrados = []; J.intentos = {};
        J.orden = J.seleccion.map(function (ids) { return az2.mezclar(ids.map(function (id) { return id + ":r"; }).concat(ids.map(function (id) { return id + ":s"; }))); });
        R.rondas[ronda].tableros = [];
        // los errores ya confirmados se conservan en el registro; solo se reabren los pares
        J.seleccion.forEach(function (ids) { ids.forEach(function (id) { if (R.pares[id]) { R.pares[id].encontrado = false; R.pares[id].intentoAcierto = null; } }); });
        DDH.guardarPartida();
      }
    };
  }

  DDH.JuegoPares = { montar: montar, elegirRonda: elegirRonda, compatibles: compatibles };
})();
;

/* ===== js/etapas/enredos.js ===== */
/* =========================================================
   Del dicho al hecho · etapas/enredos.js
   ETAPA 2 · LOS ENREDOS DE DON PEIRO
   ---------------------------------------------------------
   Cada ronda = 3 historietas (9 por partida), del nivel de
   la ronda. Las viñetas aparecen una a una, con acciones,
   expresiones y globos. Luego el estudiante elige entre 4
   refranes (orden al azar) y confirma: 2 intentos por
   desafío. Después aparece una viñeta explicativa de
   Don Peiro. Si se agotan los dos intentos, se marchita un
   copihue. Todo queda registrado.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var el = DDH.el;

  var POR_RONDA = 3, INTENTOS = 2;

  function hash(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* ---------- Selección de historietas para una ronda ---------- */
  function elegirRonda(ronda, az) {
    var pool = DDH.SITUACIONES.filter(function (s) { return s.nivel === ronda; });
    var previa = DDH.cargar("hist_enredos_prev", []);
    var frescas = az.mezclar(pool.filter(function (s) { return previa.indexOf(s.id) === -1; }));
    var resto = az.mezclar(pool.filter(function (s) { return previa.indexOf(s.id) !== -1; }));
    // evitar dos historietas con el mismo refrán correcto o el mismo escenario inicial
    var elegidas = [], usados = {};
    frescas.concat(resto).forEach(function (s) {
      if (elegidas.length >= POR_RONDA) return;
      var clave = s.correcta + "|" + s.vinetas[0].esc;
      if (usados[s.correcta] || usados[s.vinetas[0].esc]) return;
      usados[s.correcta] = usados[s.vinetas[0].esc] = true;
      elegidas.push(s.id);
    });
    if (elegidas.length < POR_RONDA) pool.forEach(function (s) { if (elegidas.length < POR_RONDA && elegidas.indexOf(s.id) === -1) elegidas.push(s.id); });
    var hist = DDH.cargar("hist_enredos_actual", []);
    DDH.guardar("hist_enredos_actual", hist.concat(elegidas));
    return elegidas;
  }

  /* ---------- Registro académico ---------- */
  function registro(e) {
    e.registro = e.registro || {};
    if (!e.registro.etapa2) {
      e.registro.etapa2 = {
        inicio: new Date().toISOString(), fin: null, tiempoMs: 0, rondas: {}, situaciones: {},
        errores: 0, ayudas: { pista: 0, descarte: 0, herradura: 0 }, reintentos: 0
      };
    }
    return e.registro.etapa2;
  }
  DDH.resumenEnredos = function (e) {
    var R = (e.registro || {}).etapa2;
    if (!R) return null;
    var l = Object.keys(R.situaciones).map(function (k) { return R.situaciones[k]; });
    var res = l.filter(function (s) { return s.resuelta; });
    return {
      total: l.length,
      resueltas: res.length,
      primerIntento: res.filter(function (s) { return s.acierto === 1; }).length,
      segundoIntento: res.filter(function (s) { return s.acierto === 2; }).length,
      falladas: res.filter(function (s) { return s.acierto === 0; }).length,
      errores: R.errores,
      ayudas: R.ayudas,
      totalAyudas: R.ayudas.pista + R.ayudas.descarte + R.ayudas.herradura,
      tiempoMs: R.tiempoMs,
      porRonda: [1, 2, 3].map(function (r) {
        var x = l.filter(function (s) { return s.ronda === r && s.resuelta; });
        return { ronda: r, total: x.length, primerIntento: x.filter(function (s) { return s.acierto === 1; }).length,
                 aciertos: x.filter(function (s) { return s.acierto > 0; }).length,
                 errores: x.reduce(function (t, s) { return t + s.errores; }, 0), tiempoMs: (R.rondas[r] || {}).tiempoMs || 0 };
      })
    };
  };

  /* ---------- Frases de Don Peiro ---------- */
  var F = {
    lee: ["Mira con atención lo que pasa en cada viñeta.", "Lee los globos y fíjate en las caras de los personajes.", "¡Atento, que aquí empieza el enredo!"],
    bien1: ["¡Exacto! Leíste el enredo como un detective.", "¡Al tiro! Ese dicho le queda como anillo al dedo.", "¡Bacán! Entendiste la historia completita.", "¡Eso! Ojo de águila y cabeza de refranero."],
    bien2: ["¡Ahí está! Al segundo intento, pero llegaste. «El que la sigue, la consigue».", "¡Bien! Corregiste a tiempo: eso también es saber leer."],
    mal1: ["Mmm, ese dicho es bueno, pero no calza tanto con esta historia. Mira de nuevo las viñetas: te queda un intento.",
           "Casi. Fíjate en lo que le pasa al personaje al final. ¡Otro intento!",
           "No es ese, pero tranquilo: hasta yo me enredo a veces. Prueba de nuevo."],
    mal2: ["Esta vez no salió, pero ahora vas a ver por qué. ¡Mira la viñeta que te preparé!",
           "No pasa nada: de los enredos también se aprende. Te lo explico con una viñeta."],
    sinPregunta: "Primero lee la historieta completa; después te ayudo con las alternativas."
  };

  /* =======================================================
     DIBUJO DE UNA VIÑETA
     ======================================================= */
  var LADO = {
    1: { centro: [50, 42] , izq: [50, 42], der: [50, 42] },
    2: { izq: [24, 38], der: [76, 38], centro: [50, 38] },
    3: { izq: [18, 31], centro: [50, 31], der: [82, 31] }
  };

  function dibujarVineta(v, sit, base, az, n, opciones) {
    opciones = opciones || {};
    var caja = el("div", { class: "vineta en-vineta" + (opciones.sinAnim ? " quieta" : " aparece") });
    if (!opciones.sinAnim) {
      // Cuando terminan sus animaciones, la viñeta deja de reservar capas gráficas
      setTimeout(function () { caja.classList.add("quieta"); }, 9000);
      if (DDH.medirFluidez) setTimeout(DDH.medirFluidez, 80);
    }
    caja.style.setProperty("--n", n);
    var hora = base._hora || "manana";
    caja.innerHTML = DDH.Escenarios.svg(v.esc, { hora: hora, azar: new DDH.Azar(hash(sit.id + v.esc)) });
    if (v.cart) caja.appendChild(el("span", { class: "cartucho en-cartucho", text: v.cart }));
    caja.appendChild(el("span", { class: "en-num", "aria-hidden": "true", text: String(n) }));

    var nAct = Math.min(3, v.actores.length) || 1;
    var posiciones = {};
    v.actores.forEach(function (ac, i) {
      var cfg = (LADO[nAct] || LADO[2])[ac.x] || [50, 36];
      posiciones[ac.rol] = ac.x;
      var r = Object.assign({}, base[ac.rol], { expresion: ac.e, brazos: ac.b });
      var w = el("div", { class: "en-actor" + (ac.an ? " an-" + ac.an : "") + " pos-" + ac.x });
      w.style.left = cfg[0] + "%";
      w.style.width = cfg[1] + "%";
      w.style.animationDelay = (0.25 + i * 0.12) + "s";
      w.innerHTML = DDH.Personajes.svg(r, { voltear: ac.x === "der" });
      caja.appendChild(w);
    });
    v.objetos.forEach(function (ob, i) {
      var u = el("div", { class: "en-objeto" + (ob.an ? " ob-" + ob.an : ""), html: DDH.Utileria.svg(ob.n) });
      u.style.left = ob.x + "%"; u.style.top = ob.y + "%"; u.style.width = ob.w + "%";
      u.style.animationDelay = (0.4 + i * 0.15) + "s";
      caja.appendChild(u);
    });
    var lados = {};
    v.globos.forEach(function (gl, i) {
      var x = posiciones[gl.rol] || "izq";
      if (lados[x]) x = x === "izq" ? "centro" : x === "der" ? "centro" : "der";
      lados[x] = true;
      var nombre = (base[gl.rol] && base[gl.rol].nombre) || "";
      var gb = el("div", { class: "globo en-globo en-g-" + x + (gl.tipo === "p" ? " pensamiento" : "") + (v.globos.length > 1 ? " dos" : ""), text: gl.t });
      gb.setAttribute("aria-label", (nombre ? nombre + (gl.tipo === "p" ? " piensa: " : " dice: ") : "") + gl.t);
      gb.style.animationDelay = (0.55 + i * 0.35) + "s";
      caja.appendChild(gb);
    });
    if (v.ono) {
      var o = el("div", { class: "en-ono", html: DDH.onomatopeya(v.ono, { azar: az }) });
      o.style.animationDelay = "0.7s";
      caja.appendChild(o);
    }
    return caja;
  }

  /* =======================================================
     MONTAJE
     ======================================================= */
  function montar(contenedor, ctx) {
    var e = ctx.estado, ronda = ctx.ronda, hud = ctx.hud, dlg = ctx.dialogo;
    var R = registro(e);
    R.rondas[ronda] = R.rondas[ronda] || { inicio: new Date().toISOString(), tiempoMs: 0 };
    var az = new DDH.Azar(e.semilla + ronda * 211 + (R.reintentos || 0) * 13);

    var J = e.juego2;
    if (!J || J.ronda !== ronda) {
      // Fase 5: las historietas y sus 4 alternativas vienen del plan de la partida
      var pc = e.plan.contexto[ronda - 1];
      J = e.juego2 = { ronda: ronda, seleccion: pc.items.map(function (x) { return x.id; }), actual: 0, alternativas: {}, horas: {}, estado: {} };
      pc.items.forEach(function (x) {
        J.alternativas[x.id] = x.alternativas.slice();
        J.horas[x.id] = az.uno(["manana", "tarde", "atardecer"]);
      });
    }
    DDH.guardarPartida();

    var raiz = el("section", { class: "juego-enredos", "aria-label": "Los enredos de Don Peiro" });
    contenedor.appendChild(raiz);

    var vivo = true, timers = [], tReloj = 0, dons = [];
    var sit = null, base = {}, estadoSit = null, fase = "leyendo", vinetaActual = 0, sinVidas = false;
    var tira, zonaPregunta, botonSeguir, alts = {}, confirmarBtn, elegida = null;

    function later(fn, ms) { var t = setTimeout(function () { if (vivo) fn(); }, ms); timers.push(t); return t; }
    function decir(lista, pose) { dlg.decir(Array.isArray(lista) ? DDH.azar.uno(lista) : lista, { pose: pose }); }

    /* ---------- Tiempo activo ---------- */
    function tic() {
      if (!vivo) return;
      var modal = DDH.$("#capa-modal");
      if (document.visibilityState === "visible" && (!modal || modal.hidden)) {
        R.tiempoMs += 1000; R.rondas[ronda].tiempoMs += 1000;
        if (sit && R.situaciones[sit.id]) R.situaciones[sit.id].tiempoMs += 1000;
        if (R.tiempoMs % 5000 === 0) DDH.guardarPartida();
      }
      tReloj = setTimeout(tic, 1000);
    }

    /* ---------- Reparto de personajes de la situación ---------- */
    function prepararReparto(s) {
      var azS = new DDH.Azar(hash(s.id) + e.semilla);
      base = { _hora: J.horas[s.id] || "manana" };
      Object.keys(s.reparto).forEach(function (rol) {
        var ref = s.reparto[rol];
        base[rol] = DDH.Historieta.personaje(ref, azS);
      });
    }

    /* ---------- Mostrar una situación ---------- */
    function mostrarSituacion() {
      dons.forEach(function (d) { d.destruir(); }); dons = [];
      raiz.innerHTML = "";
      var id = J.seleccion[J.actual];
      sit = DDH.situacionPorId(id);
      prepararReparto(sit);
      estadoSit = J.estado[id] || (J.estado[id] = { intentos: 0, incorrectas: [], eliminadas: [], resuelta: false });
      if (!R.situaciones[id]) {
        var ref = DDH.refranPorId(sit.correcta);
        R.situaciones[id] = { id: id, ronda: ronda, refran: sit.correcta, texto: ref.texto, intentos: 0, errores: 0, acierto: null, resuelta: false, asistido: false, elecciones: [], ayudas: 0, tiempoMs: 0 };
      }
      elegida = null; alts = {};
      fase = "leyendo"; vinetaActual = 0;

      raiz.appendChild(el("div", { class: "en-cabecera" }, [
        el("span", { class: "cartucho", text: "Ronda " + ronda + " · Historieta " + (J.actual + 1) + " de " + J.seleccion.length }),
        el("span", { class: "en-nivel", text: DDH.config.rondas[ronda - 1].nivel })
      ]));
      tira = el("div", { class: "en-tira n" + sit.vinetas.length });
      raiz.appendChild(tira);
      zonaPregunta = el("div", { class: "en-zona" });
      raiz.appendChild(zonaPregunta);

      if (estadoSit.resuelta) {
        // ya respondida (continuar partida): mostrar todo y la explicación
        sit.vinetas.forEach(function (v, i) { tira.appendChild(dibujarVineta(v, sit, base, az, i + 1, { sinAnim: true })); });
        vinetaActual = sit.vinetas.length;
        mostrarPregunta(true);
        mostrarExplicacion(true);
        return;
      }
      siguienteVineta();
      decir(F.lee, "explicando");
    }

    function siguienteVineta() {
      if (vinetaActual >= sit.vinetas.length) return;
      var v = sit.vinetas[vinetaActual];
      var caja = dibujarVineta(v, sit, base, az, vinetaActual + 1);
      tira.appendChild(caja);
      vinetaActual++;
      DDH.sonar("pagina");
      if (v.ono) later(function () { DDH.sonar(DDH.azar.uno(["boing", "plop", "sorpresa"])); }, 700);
      zonaPregunta.innerHTML = "";
      if (vinetaActual < sit.vinetas.length) {
        botonSeguir = DDH.boton("Siguiente viñeta", { icono: "flecha", estilo: "amarillo", clase: "en-seguir", alClic: siguienteVineta });
        var filaSeguir = el("div", { class: "en-acciones" }, [botonSeguir]);
        zonaPregunta.appendChild(filaSeguir);
        later(function () { try { filaSeguir.scrollIntoView({ behavior: DDH.movimientoReducido() ? "auto" : "smooth", block: "end" }); } catch (x) {} }, 120);
        later(function () { if (botonSeguir) botonSeguir.classList.add("llama"); }, 2600);
      } else {
        later(function () { mostrarPregunta(false); }, 900);
      }
    }

    /* ---------- Pregunta con 4 alternativas ---------- */
    function mostrarPregunta(restaurando) {
      fase = estadoSit.resuelta ? "resuelta" : "pregunta";
      zonaPregunta.innerHTML = "";
      var caja = el("div", { class: "en-pregunta" + (restaurando ? "" : " aparece") });
      caja.appendChild(el("h2", { class: "en-preg-titulo", text: sit.pregunta }));
      var lista = el("div", { class: "en-alternativas", role: "radiogroup", "aria-label": "Alternativas" });
      J.alternativas[sit.id].forEach(function (rid, i) {
        var ref = DDH.refranPorId(rid);
        var b = el("button", { type: "button", class: "alternativa en-alt", role: "radio", "aria-checked": "false", "data-letra": "ABCD"[i], "data-id": rid }, [el("span", { text: "«" + ref.texto + "»" })]);
        if (estadoSit.incorrectas.indexOf(rid) !== -1) marcarIncorrecta(b);
        if (estadoSit.eliminadas.indexOf(rid) !== -1) marcarEliminada(b);
        if (estadoSit.resuelta && rid === sit.correcta) b.classList.add("correcta");
        if (estadoSit.resuelta) b.disabled = true;
        b.addEventListener("click", function () { elegir(rid); });
        alts[rid] = b;
        lista.appendChild(b);
      });
      caja.appendChild(lista);
      var pie = el("div", { class: "en-acciones" });
      confirmarBtn = DDH.boton("Confirmar respuesta", { icono: "estrella", estilo: "amarillo", clase: "en-confirmar", deshabilitado: true, alClic: confirmar });
      var fichas = el("span", { class: "jp-intentos en-intentos", "aria-label": "Intentos disponibles: " + (INTENTOS - estadoSit.intentos) });
      for (var k = 0; k < INTENTOS; k++) fichas.appendChild(el("i", { class: k < INTENTOS - estadoSit.intentos ? "disp" : "usado" }));
      if (!estadoSit.resuelta) { pie.appendChild(el("span", { class: "en-intentos-txt" }, ["Intentos: ", fichas])); pie.appendChild(confirmarBtn); }
      caja.appendChild(pie);
      zonaPregunta.appendChild(caja);
      if (!restaurando) {
        dlg.decir(sit.pregunta + " Elige y luego confirma.", { pose: "pensando" });
        later(function () { try { caja.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (x) {} }, 80);
      }
    }
    function marcarIncorrecta(b) {
      b.classList.add("incorrecta"); b.disabled = true; b.setAttribute("aria-disabled", "true");
      if (!b.querySelector(".en-sello")) b.appendChild(el("span", { class: "en-sello mal", "aria-hidden": "true", text: "✗ NO" }));
    }
    function marcarEliminada(b) {
      b.classList.add("eliminada"); b.disabled = true;
      if (!b.querySelector(".en-tijera")) b.appendChild(el("span", { class: "en-tijera", "aria-hidden": "true", html: DDH.icono("descarte") }));
    }

    function elegir(rid) {
      if (fase !== "pregunta") return;
      var b = alts[rid];
      if (!b || b.disabled) return;
      elegida = rid;
      Object.keys(alts).forEach(function (k) { alts[k].classList.toggle("elegida", k === rid); alts[k].setAttribute("aria-checked", k === rid ? "true" : "false"); });
      DDH.sonar("clic");
      confirmarBtn.disabled = false;
      confirmarBtn.classList.add("llama");
      try { confirmarBtn.parentNode.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (x) {}
    }

    function confirmar() {
      if (fase !== "pregunta" || !elegida) return;
      var reg = R.situaciones[sit.id];
      estadoSit.intentos++; reg.intentos++;
      reg.elecciones.push(elegida);
      confirmarBtn.disabled = true; confirmarBtn.classList.remove("llama");
      var b = alts[elegida];
      if (elegida === sit.correcta) {
        fase = "resuelta";
        estadoSit.resuelta = true; reg.resuelta = true; reg.acierto = estadoSit.intentos;
        b.classList.remove("elegida"); b.classList.add("correcta");
        b.appendChild(el("span", { class: "en-sello ok", "aria-hidden": "true", text: "¡CORRECTO!" }));
        Object.keys(alts).forEach(function (k) { alts[k].disabled = true; });
        DDH.sonar("sello"); later(function () { DDH.sonar("exito"); }, 200);
        hud.sumarMonedas(estadoSit.intentos === 1 ? 15 : 8);
        DDH.Recompensas.alResolver(estadoSit.intentos, false);
        DDH.lanzarOnomatopeya(ctx.pagina, DDH.azar.uno(["¡BACÁN!", "¡ESO!", "¡AL PELO!"]), { x: 50, y: 40, combo: { fondo: "#8DBF5A", letra: "#FFF8E6" } });
        decir(estadoSit.intentos === 1 ? F.bien1 : F.bien2, "celebrando");
        terminarDesafio();
        return;
      }
      // error confirmado
      reg.errores++; R.errores++;
      estadoSit.incorrectas.push(elegida);
      marcarIncorrecta(b);
      b.classList.remove("elegida");
      elegida = null;
      DDH.sonar("sello_mal");
      var fichas = DDH.$$(".en-intentos i", zonaPregunta);
      if (fichas[INTENTOS - estadoSit.intentos]) { fichas[INTENTOS - estadoSit.intentos].className = "usado"; }
      if (estadoSit.intentos < INTENTOS) {
        decir(F.mal1, "pensando");
        DDH.guardarPartida();
        return;
      }
      // sin intentos: se revela la respuesta
      fase = "resuelta";
      estadoSit.resuelta = true; reg.resuelta = true; reg.acierto = 0;
      alts[sit.correcta].classList.add("correcta", "revelada");
      Object.keys(alts).forEach(function (k) { alts[k].disabled = true; });
      var quedan = e.vidas;
      if (e.protegido) {
        e.protegido = false; e.herraduraSalvo = (e.herraduraSalvo || 0) + 1;
        DDH.lanzarOnomatopeya(ctx.pagina, "¡UF!", { x: 50, y: 40, combo: { fondo: "#7FB3D5", letra: "#FFF8E6" } });
        dlg.decir("La herradura salvó tu copihue. Ahora mira la explicación.", { pose: "sorprendido" });
      } else {
        quedan = hud.perderVida();
        DDH.lanzarOnomatopeya(ctx.pagina, "¡PLOP!", { x: 50, y: 40, combo: { fondo: "#FFF8E6", letra: "#C8312B" } });
        decir(F.mal2, "preocupado");
      }
      sinVidas = quedan <= 0;
      DDH.Recompensas.alResolver(0, false);
      terminarDesafio();
    }

    function terminarDesafio() {
      e.progreso = J.seleccion.filter(function (id) { return J.estado[id] && J.estado[id].resuelta; }).length;
      hud.fijarProgreso(e.progreso);
      DDH.guardarPartida();
      var pie = DDH.$(".en-acciones", zonaPregunta); if (pie) pie.remove();
      later(function () { mostrarExplicacion(false); }, 1100);
    }

    /* ---------- Viñeta explicativa de Don Peiro ---------- */
    function mostrarExplicacion(restaurando) {
      var ref = DDH.refranPorId(sit.correcta);
      var caja = el("div", { class: "vineta en-vineta en-explica" + (restaurando ? "" : " aparece") });
      caja.innerHTML = DDH.Escenarios.svg(sit.vinetas[sit.vinetas.length - 1].esc, { hora: base._hora, azar: new DDH.Azar(hash(sit.id + "x")) });
      caja.appendChild(el("div", { class: "en-velo" }));
      caja.appendChild(el("span", { class: "cartucho en-cartucho", text: "Don Peiro explica…" }));
      var donCaja = el("div", { class: "en-don" });
      caja.appendChild(donCaja);
      var objs = sit.expl.o || [];
      objs.forEach(function (ob, i) {
        // la utilería explicativa va en una fila bajo el globo de Don Peiro
        var u = el("div", { class: "en-objeto" + (ob.an ? " ob-" + ob.an : ""), html: DDH.Utileria.svg(ob.n) });
        var ancho = Math.min(ob.w, objs.length > 1 ? 16 : 22);
        u.style.left = (objs.length > 1 ? 56 + i * (36 / objs.length) + 8 : 70) + "%"; u.style.top = "76%"; u.style.width = ancho + "%";
        u.style.animationDelay = (0.5 + i * 0.2) + "s";
        caja.appendChild(u);
      });
      caja.appendChild(el("div", { class: "globo cola-izq en-globo-don", text: sit.expl.t }));
      var tarjeta = el("div", { class: "en-refran" }, [
        el("strong", { text: "«" + ref.texto + "»" }),
        el("span", { text: "Significa: " + ref.significado })
      ]);
      var bloque = el("div", { class: "en-explicacion" + (restaurando ? "" : " aparece") }, [caja, tarjeta]);
      zonaPregunta.appendChild(bloque);
      var dp = DDH.DonPeiro.crear(donCaja, { pose: sit.expl.p || "explicando", hervor: false });
      dons.push(dp);
      dp.hablar(true); later(function () { dp.hablar(false); }, 2600);
      if (sinVidas) {
        // sin copihues: se muestra la explicación y luego la oportunidad de recuperación
        later(ctx.alSinVidas, 2600);
        return;
      }
      ponerSiguiente(restaurando, bloque);
    }
    function ponerSiguiente(restaurando, bloque) {
      var ultima = J.actual >= J.seleccion.length - 1;
      var sig = DDH.boton(ultima ? "Terminar la ronda" : "Siguiente historieta", { icono: "flecha", estilo: "amarillo", clase: "boton-grande en-siguiente", alClic: avanzar });
      zonaPregunta.appendChild(el("div", { class: "en-acciones" }, [sig]));
      if (!restaurando) {
        DDH.sonar("pagina");
        if (bloque) later(function () { try { bloque.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (x) {} }, 120);
      }
    }

    function avanzar() {
      if (!estadoSit || !estadoSit.resuelta || sinVidas) return;
      if (J.actual < J.seleccion.length - 1) {
        J.actual++;
        DDH.guardarPartida();
        DDH.sonar("pagina");
        raiz.classList.remove("pasa"); void raiz.offsetWidth; raiz.classList.add("pasa");
        mostrarSituacion();
        try { ctx.pagina.scrollTo({ top: 0, behavior: "smooth" }); } catch (x) { ctx.pagina.scrollTop = 0; }
      } else {
        R.rondas[ronda].fin = new Date().toISOString();
        DDH.guardarPartida();
        ctx.alCompletarRonda();
      }
    }

    /* ---------- Ayudas ---------- */
    function usarAyuda(a) {
      if (!sit) return false;
      var reg = R.situaciones[sit.id];
      if (a.clave === "pista") {
        if (estadoSit.resuelta) { dlg.decir("Esta historieta ya está resuelta. Guarda la ampolleta para la siguiente.", { pose: "aconsejando" }); return false; }
        R.ayudas.pista++; reg.ayudas++;
        dlg.decir("Pista: " + sit.pista, { pose: "aconsejando" });
        DDH.guardarPartida();
        return true;
      }
      if (a.clave === "descarte") {
        if (fase !== "pregunta") { dlg.decir(F.sinPregunta, { pose: "sorprendido" }); return false; }
        var cand = Object.keys(alts).filter(function (k) { return k !== sit.correcta && !alts[k].disabled; });
        if (cand.length <= 1) { dlg.decir("Ya quedan muy pocas alternativas: ¡tú puedes elegir!", { pose: "aconsejando" }); return false; }
        var x = DDH.azar.uno(cand);
        estadoSit.eliminadas.push(x);
        if (elegida === x) { elegida = null; confirmarBtn.disabled = true; }
        alts[x].classList.remove("elegida");
        marcarEliminada(alts[x]);
        R.ayudas.descarte++; reg.ayudas++;
        DDH.sonar("papel");
        DDH.lanzarOnomatopeya(ctx.pagina, "¡ZAS!", { x: 50, y: 50 });
        dlg.decir("¡Zas! Recorté una alternativa que no corresponde.", { pose: "senalando" });
        DDH.guardarPartida();
        return true;
      }
      if (a.clave === "herradura") {
        if (e.protegido) { dlg.decir("Ya tienes una herradura puesta. ¡No seas tan supersticioso!", { pose: "riendose" }); return false; }
        e.protegido = true; R.ayudas.herradura++;
        dlg.decir("¡La herradura de la suerte! Si fallas los dos intentos, no se marchitará tu copihue.", { pose: "celebrando" });
        DDH.guardarPartida();
        return true;
      }
      if (a.clave === "comodin") {
        if (estadoSit.resuelta) { dlg.decir("Esta historieta ya está resuelta. Guarda el Refranero para cuando lo necesites.", { pose: "aconsejando" }); return false; }
        if (fase !== "pregunta") { dlg.decir("Primero lee todas las viñetas; después, si te quedas pegado, abro el Refranero.", { pose: "sorprendido" }); return false; }
        R.ayudas.comodin = (R.ayudas.comodin || 0) + 1; reg.ayudas++;
        fase = "resuelta";
        estadoSit.resuelta = true; reg.resuelta = true; reg.acierto = 0; reg.asistido = true;
        alts[sit.correcta].classList.add("correcta", "revelada");
        Object.keys(alts).forEach(function (k) { alts[k].disabled = true; });
        DDH.Recompensas.alResolver(0, true);
        dlg.decir("Abrí el Refranero: la respuesta era «" + DDH.refranPorId(sit.correcta).texto + "». Esta historieta queda como resuelta con ayuda.", { pose: "explicando" });
        terminarDesafio();
        return true;
      }
      return false;
    }

    /* ---------- Modo docente ---------- */
    function panelDocente() {
      var p = el("div", { class: "jp-docente" }, [el("strong", { text: "Docente: " })]);
      p.appendChild(DDH.boton("Mostrar todo y la respuesta", { clase: "jp-b", alClic: function () {
        while (vinetaActual < sit.vinetas.length) siguienteVineta();
        later(function () { if (alts[sit.correcta]) alts[sit.correcta].classList.add("sol-docente"); }, 1000);
      } }));
      contenedor.appendChild(p);
    }

    /* ---------- Botones fijos justo sobre el diálogo ---------- */
    var ro = null;
    function medirDialogo() { if (dlg.elemento) ctx.pagina.style.setProperty("--alto-dialogo", (dlg.elemento.offsetHeight - 6) + "px"); }
    if (window.ResizeObserver) { ro = new ResizeObserver(medirDialogo); ro.observe(dlg.elemento); }
    medirDialogo();

    /* ---------- Arranque ---------- */
    e.progreso = J.seleccion.filter(function (id) { return J.estado[id] && J.estado[id].resuelta; }).length;
    hud.fijarProgreso(e.progreso);
    // si la situación actual ya estaba resuelta y no es la última, pasar a la siguiente al reanudar
    mostrarSituacion();
    if (DDH.docente) panelDocente();
    tic();

    return {
      usarAyuda: usarAyuda,
      reanudar: function () { if (!sinVidas) return; sinVidas = false; ponerSiguiente(false, null); },
      destruir: function () { vivo = false; timers.forEach(clearTimeout); clearTimeout(tReloj); dons.forEach(function (d) { d.destruir(); }); if (ro) ro.disconnect(); },
      reiniciarRonda: function () {
        R.reintentos = (R.reintentos || 0) + 1;
        J.actual = 0; J.estado = {};
        var az2 = new DDH.Azar(e.semilla + ronda * 211 + R.reintentos * 13);
        J.seleccion.forEach(function (id) {
          var s = DDH.situacionPorId(id);
          J.alternativas[id] = az2.mezclar([s.correcta].concat(s.distractores));
          if (R.situaciones[id]) { R.situaciones[id].resuelta = false; R.situaciones[id].acierto = null; }
        });
        DDH.guardarPartida();
      }
    };
  }

  DDH.JuegoEnredos = { montar: montar, elegirRonda: elegirRonda };

  /* Herramientas de historieta compartidas con la Etapa 3 */
  DDH.Historieta = {
    /* ref: id del elenco, "?m"/"?f" o "?f|Nombre|cuerpo|mayor" (personaje sorteado con nombre) */
    personaje: function (ref, azS) {
      if (ref.charAt(0) === "?") {
        var p = ref.split("|");
        var r = DDH.Personajes.aleatorio(azS, { genero: p[0].charAt(1) || "m", cuerpo: p[2] || "medio", nombre: p[1] || null });
        if (p[3] === "mayor") { r.colorPelo = "#D9D4CB"; r.lentes = azS.num() < 0.6; }
        return r;
      }
      return DDH.Personajes.variar(DDH.Personajes.buscar(ref) || DDH.Personajes.elenco[0], azS);
    },
    dibujar: dibujarVineta,
    hash: hash,
    reparto: function (reparto, semilla, hora) {
      var azS = new DDH.Azar(semilla);
      var base = { _hora: hora || "manana" };
      Object.keys(reparto).forEach(function (rol) {
        var ref = reparto[rol];
        base[rol] = DDH.Historieta.personaje(ref, azS);
      });
      return base;
    }
  };
})();
;

/* ===== js/etapas/desafios.js ===== */
/* =========================================================
   Del dicho al hecho · etapas/desafios.js
   ETAPA 3 · LOS DESAFÍOS DE DON PEIRO
   ---------------------------------------------------------
   14 desafíos por partida (rondas de 5, 5 y 4), intercalados:
     A · Completar (4): fragmento, arrastrar palabras,
         ordenar segmentos, opciones en el espacio.
     B · Corregir (4): tocar el fragmento errado y reemplazarlo.
         Las variantes legítimas no se penalizan.
     C · Aplicar (6): aconsejar con un refrán; la historieta
         continúa con consecuencias según la elección.
   Dos intentos confirmados por desafío. Registro por modalidad.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var el = DDH.el;
  var INTENTOS = 2;
  var MECANICAS = ["fragmento", "arrastrar", "ordenar", "opciones"];
  var NOMBRE_TIPO = { A: "Completar", B: "Corregir", C: "Aplicar" };
  var NOMBRE_MEC = { fragmento: "Elige el final", arrastrar: "Arrastra las palabras", ordenar: "Ordena el refrán", opciones: "Completa el espacio" };

  function porId(lista, id) { for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i]; return null; }
  function item(p) { return DDH.Banco.desafio(p.tipo, p.id); }

  /* ---------- Plan de la etapa: 14 desafíos en 3 rondas ---------- */
  function plan(e) {
    if (e.juego3 && e.juego3.plan) return e.juego3.plan;
    if (e.plan) {
      // Fase 5: los 14 desafíos y sus mecánicas vienen del plan de la partida
      e.juego3 = { plan: e.plan.desafios.map(function (r) { return r.map(function (x) { return { tipo: x.tipo, id: x.id, mec: x.mec }; }); }), ronda: 0, actual: 0, estado: {}, orden: {} };
      return e.juego3.plan;
    }
    var az = new DDH.Azar(e.semilla + 3333);
    // C: 2 por ronda; A y B: 4 cada uno, con al menos uno por ronda
    var ab = az.mezclar([[2, 1], [1, 2], [1, 1]]);
    // la ronda 3 tiene 4 desafíos: le corresponde la combinación [1,1]
    var r12 = ab.filter(function (x) { return !(x[0] === 1 && x[1] === 1); });
    var mezcla = [r12[0], r12[1], [1, 1]];
    var previa = DDH.cargar("hist_desafios_prev", []);
    var usadosRef = {};
    var tipos = [];
    var planR = [1, 2, 3].map(function (r) {
      var lista = [];
      var n = { A: mezcla[r - 1][0], B: mezcla[r - 1][1], C: 2 };
      ["C", "A", "B"].forEach(function (t) {
        var pool = { A: DDH.DESAFIOS.completar, B: DDH.DESAFIOS.corregir, C: DDH.DESAFIOS.aplicar }[t].filter(function (x) { return x.nivel === r; });
        var orden = az.mezclar(pool.filter(function (x) { return previa.indexOf(x.id) === -1; })).concat(az.mezclar(pool.filter(function (x) { return previa.indexOf(x.id) !== -1; })));
        var k = 0;
        orden.forEach(function (x) {
          if (k >= n[t] || usadosRef[x.ref]) return;
          usadosRef[x.ref] = true; k++;
          lista.push({ tipo: t, id: x.id });
        });
        orden.forEach(function (x) { if (k < n[t] && !lista.some(function (l) { return l.id === x.id; })) { lista.push({ tipo: t, id: x.id }); k++; } });
      });
      return az.mezclar(lista);
    });
    // mecánicas distintas para los 4 de completar, en orden de aparición
    var mecs = az.mezclar(MECANICAS), mi = 0;
    planR.forEach(function (lista) { lista.forEach(function (p) { if (p.tipo === "A") p.mec = mecs[mi++ % 4]; }); });
    var ids = [];
    planR.forEach(function (l) { l.forEach(function (p) { ids.push(p.id); }); });
    DDH.guardar("hist_desafios_actual", ids);
    e.juego3 = { plan: planR, ronda: 0, actual: 0, estado: {}, orden: {} };
    return planR;
  }

  /* ---------- Registro ---------- */
  function registro(e) {
    e.registro = e.registro || {};
    if (!e.registro.etapa3) {
      e.registro.etapa3 = { inicio: new Date().toISOString(), fin: null, tiempoMs: 0, rondas: {}, desafios: {}, errores: 0, ayudas: { pista: 0, descarte: 0, herradura: 0 }, reintentos: 0, variantesConsultadas: 0 };
    }
    return e.registro.etapa3;
  }
  DDH.resumenDesafios = function (e) {
    var R = (e.registro || {}).etapa3;
    if (!R) return null;
    var l = Object.keys(R.desafios).map(function (k) { return R.desafios[k]; }).filter(function (d) { return d.resuelto; });
    function modo(t) {
      var x = l.filter(function (d) { return d.tipo === t; });
      return { total: x.length, primerIntento: x.filter(function (d) { return d.acierto === 1; }).length, segundoIntento: x.filter(function (d) { return d.acierto === 2; }).length,
               fallados: x.filter(function (d) { return d.acierto === 0; }).length, errores: x.reduce(function (s, d) { return s + d.errores; }, 0) };
    }
    return {
      total: l.length,
      primerIntento: l.filter(function (d) { return d.acierto === 1; }).length,
      segundoIntento: l.filter(function (d) { return d.acierto === 2; }).length,
      fallados: l.filter(function (d) { return d.acierto === 0; }).length,
      errores: R.errores, ayudas: R.ayudas, totalAyudas: R.ayudas.pista + R.ayudas.descarte + R.ayudas.herradura, tiempoMs: R.tiempoMs,
      porModalidad: { A: modo("A"), B: modo("B"), C: modo("C") },
      porRonda: [1, 2, 3].map(function (r) {
        var x = l.filter(function (d) { return d.ronda === r; });
        return { ronda: r, total: x.length, aciertos: x.filter(function (d) { return d.acierto > 0; }).length, primerIntento: x.filter(function (d) { return d.acierto === 1; }).length,
                 errores: x.reduce(function (s, d) { return s + d.errores; }, 0), tiempoMs: (R.rondas[r] || {}).tiempoMs || 0 };
      })
    };
  };

  var F = {
    bien1: ["¡Exacto! Ese refrán te lo sabes al revés y al derecho.", "¡Al pelo! Así se dice.", "¡Bacán! Ni yo lo habría dicho mejor.", "¡Eso! Directo al refranero."],
    bien2: ["¡Ahí está! Al segundo intento, pero salió.", "¡Bien corregido! «El que la sigue, la consigue»."],
    mal1: ["Mmm, no es tanto así. Mira de nuevo: te queda un intento.", "¡Casi! Revisa con calma y prueba otra vez.", "No pasa nada, hasta yo me trabo con los dichos. ¡Otro intento!"],
    mal2: ["Esta vez no salió. Mira cómo es el refrán y qué significa.", "No resultó, pero ahora lo vas a recordar para siempre."],
    malC: ["Uy, ese consejo no resultó. ¿Qué otro refrán le darías?", "Mmm, mira cómo terminó… ¡Prueba con otro consejo!"]
  };

  /* =======================================================
     MONTAJE
     ======================================================= */
  function montar(contenedor, ctx) {
    var e = ctx.estado, ronda = ctx.ronda, hud = ctx.hud, dlg = ctx.dialogo;
    var R = registro(e);
    R.rondas[ronda] = R.rondas[ronda] || { inicio: new Date().toISOString(), tiempoMs: 0 };
    var P = plan(e);
    var J = e.juego3;
    if (J.ronda !== ronda) { J.ronda = ronda; J.actual = 0; }
    var lista = P[ronda - 1];
    DDH.guardarPartida();

    var raiz = el("section", { class: "juego-desafios", "aria-label": "Los desafíos de Don Peiro" });
    contenedor.appendChild(raiz);
    var vivo = true, timers = [], tReloj = 0, dons = [], fase = "", it = null, pl = null, est = null, reg = null, sinVidas = false;
    var zona, accion;

    function later(fn, ms) { var t = setTimeout(function () { if (vivo) fn(); }, ms); timers.push(t); return t; }
    function decir(l, pose) { dlg.decir(Array.isArray(l) ? DDH.azar.uno(l) : l, { pose: pose }); }
    function azItem(sal) { return new DDH.Azar(DDH.Historieta.hash(pl.id + (sal || "")) + e.semilla + (R.reintentos || 0)); }

    function tic() {
      if (!vivo) return;
      var modal = DDH.$("#capa-modal");
      if (document.visibilityState === "visible" && (!modal || modal.hidden)) {
        R.tiempoMs += 1000; R.rondas[ronda].tiempoMs += 1000;
        if (reg) reg.tiempoMs += 1000;
        if (R.tiempoMs % 5000 === 0) DDH.guardarPartida();
      }
      tReloj = setTimeout(tic, 1000);
    }
    var ro = null;
    function medirDialogo() { if (dlg.elemento) ctx.pagina.style.setProperty("--alto-dialogo", (dlg.elemento.offsetHeight - 6) + "px"); }
    if (window.ResizeObserver) { ro = new ResizeObserver(medirDialogo); ro.observe(dlg.elemento); }
    medirDialogo();

    /* ---------- Utilidades de interfaz ---------- */
    function fichas() {
      var f = el("span", { class: "jp-intentos", "aria-label": "Intentos disponibles: " + (INTENTOS - est.intentos) });
      for (var k = 0; k < INTENTOS; k++) f.appendChild(el("i", { class: k < INTENTOS - est.intentos ? "disp" : "usado" }));
      return el("span", { class: "en-intentos-txt" }, ["Intentos: ", f]);
    }
    function barraConfirmar(texto, alClic) {
      accion = el("div", { class: "en-acciones ds-accion" });
      var b = DDH.boton(texto || "Confirmar", { icono: "estrella", estilo: "amarillo", clase: "ds-confirmar", deshabilitado: true, alClic: alClic });
      accion.appendChild(fichas()); accion.appendChild(b);
      accion.boton = b;
      return accion;
    }
    function habilitar(si) { if (accion && accion.boton) { accion.boton.disabled = !si; accion.boton.classList.toggle("llama", !!si); } }
    function verAbajo(n) { later(function () { try { n.scrollIntoView({ behavior: DDH.movimientoReducido() ? "auto" : "smooth", block: "nearest" }); } catch (x) {} }, 120); }

    function vinetaPersonaje(esc, rolId, expresion, brazos, texto, cart, extra) {
      var base = DDH.Historieta.reparto({ A: rolId }, DDH.Historieta.hash(pl.id) + e.semilla, J.orden[pl.id + "h"] || "manana");
      var v = { esc: esc, cart: cart || "", actores: [{ rol: "A", e: expresion, b: brazos, x: "izq", an: extra || "" }], globos: texto ? [{ rol: "A", t: texto }] : [], objetos: [], ono: "" };
      var caja = DDH.Historieta.dibujar(v, { id: pl.id }, base, azItem("v"), 1);
      caja.classList.add("ds-vineta");
      return caja;
    }

    /* ---------- Paso de un desafío al siguiente ---------- */
    function mostrar() {
      dons.forEach(function (d) { d.destruir(); }); dons = [];
      raiz.innerHTML = "";
      sinVidas = false;
      pl = lista[J.actual];
      it = item(pl);
      est = J.estado[pl.id] || (J.estado[pl.id] = { intentos: 0, resuelto: false, malas: [], descartes: [], fijos: [] });
      if (!J.orden[pl.id + "h"]) J.orden[pl.id + "h"] = azItem("h").uno(["manana", "tarde", "atardecer"]);
      if (!R.desafios[pl.id]) {
        R.desafios[pl.id] = { id: pl.id, tipo: pl.tipo, mecanica: pl.mec || null, ronda: ronda, refran: it.ref, intentos: 0, errores: 0, acierto: null, resuelto: false, asistido: false, respuestas: [], ayudas: 0, tiempoMs: 0 };
      }
      reg = R.desafios[pl.id];
      var cab = el("div", { class: "en-cabecera" }, [
        el("span", { class: "cartucho", text: "Ronda " + ronda + " · Desafío " + (J.actual + 1) + " de " + lista.length }),
        el("span", { class: "ds-tipo ds-tipo-" + pl.tipo, text: NOMBRE_TIPO[pl.tipo] + (pl.mec ? " · " + NOMBRE_MEC[pl.mec] : "") })
      ]);
      raiz.appendChild(cab);
      zona = el("div", { class: "ds-zona" });
      raiz.appendChild(zona);
      raiz.classList.remove("pasa"); void raiz.offsetWidth; raiz.classList.add("pasa");
      fase = "juego";
      if (pl.tipo === "A") montarA();
      else if (pl.tipo === "B") montarB();
      else montarC();
      if (est.resuelto) { fase = "resuelto"; cerrar(true); return; }
      if (pl.tipo !== "C") {
        var intro = {
          fragmento: "Toca el final que le corresponde al refrán y confirma.",
          arrastrar: "Arrastra cada palabra a su espacio… o tócala, que también vale.",
          ordenar: "Pon los trozos en orden: arrástralos o tócalos uno por uno, del primero al último.",
          opciones: "Abre el espacio y elige la palabra que falta.",
          B: "¡Ojo! Este refrán viene chueco. Toca la parte equivocada y después elige cómo se dice bien."
        }[pl.tipo === "B" ? "B" : pl.mec];
        dlg.decir(intro, { pose: pl.tipo === "B" ? "sorprendido" : "senalando" });
      } else dlg.decir("Lee la historieta. Al final tendrás que darle un consejo al personaje.", { pose: "explicando" });
    }

    /* ---------- Resultado de un intento (común) ---------- */
    function registrarIntento(ok, respuesta) {
      est.intentos++; reg.intentos++;
      reg.respuestas.push(respuesta);
      if (ok) {
        est.resuelto = true; reg.resuelto = true; reg.acierto = est.intentos;
        DDH.sonar("sello"); later(function () { DDH.sonar("exito"); }, 200);
        hud.sumarMonedas(pl.tipo === "C" ? (est.intentos === 1 ? 15 : 8) : (est.intentos === 1 ? 12 : 6));
        DDH.lanzarOnomatopeya(ctx.pagina, DDH.azar.uno(["¡BACÁN!", "¡ESO!", "¡AL PELO!", "¡SEÑOR!"]), { x: 50, y: 40, combo: { fondo: "#8DBF5A", letra: "#FFF8E6" } });
        decir(est.intentos === 1 ? F.bien1 : F.bien2, "celebrando");
        DDH.Recompensas.alResolver(est.intentos, false);
        return "bien";
      }
      reg.errores++; R.errores++;
      DDH.sonar("sello_mal");
      if (est.intentos < INTENTOS) { decir(pl.tipo === "C" ? F.malC : F.mal1, "pensando"); DDH.guardarPartida(); return "otra"; }
      est.resuelto = true; reg.resuelto = true; reg.acierto = 0;
      var quedan = e.vidas;
      if (e.protegido) {
        e.protegido = false; e.herraduraSalvo = (e.herraduraSalvo || 0) + 1;
        DDH.lanzarOnomatopeya(ctx.pagina, "¡UF!", { x: 50, y: 40, combo: { fondo: "#7FB3D5", letra: "#FFF8E6" } });
        dlg.decir("La herradura salvó tu copihue. Mira la respuesta correcta.", { pose: "sorprendido" });
      } else {
        quedan = hud.perderVida();
        DDH.lanzarOnomatopeya(ctx.pagina, "¡PLOP!", { x: 50, y: 40, combo: { fondo: "#FFF8E6", letra: "#C8312B" } });
        decir(F.mal2, "preocupado");
      }
      sinVidas = quedan <= 0;
      DDH.Recompensas.alResolver(0, false);
      return "fin";
    }
    function progreso() {
      e.progreso = lista.filter(function (p) { return J.estado[p.id] && J.estado[p.id].resuelto; }).length;
      hud.fijarProgreso(e.progreso);
      DDH.guardarPartida();
    }

    /* ---------- Cierre de cada desafío: Don Peiro explica ---------- */
    function cerrar(restaurando, textoDon) {
      progreso();
      if (accion) { accion.remove(); accion = null; }
      var ref = DDH.refranPorId(it.ref);
      var caja = el("div", { class: "ds-cierre" + (restaurando ? "" : " aparece") });
      var don = el("div", { class: "ds-cierre-don" });
      caja.appendChild(don);
      var sig = ref.significado.charAt(0).toLowerCase() + ref.significado.slice(1);
      var intro = azItem("x").uno(["Este refrán nos enseña que ", "Cuando alguien lo dice, quiere decir que ", "La moraleja es que ", "Lo usamos para recordar que "]);
      var texto = textoDon || (pl.tipo === "C" ? it.expl : (pl.tipo === "B" && it.nota ? it.nota + " " : "") + intro + sig.replace(/\.$/, "") + ".");
      caja.appendChild(el("div", { class: "globo cola-izq ds-cierre-globo", text: texto }));
      zona.appendChild(caja);
      zona.appendChild(el("div", { class: "en-refran ds-refran" + (restaurando ? "" : " aparece") }, [el("strong", { text: "«" + ref.texto + "»" }), pl.tipo === "C" ? el("span", { text: "Significa: " + ref.significado }) : null]));
      var dp = DDH.DonPeiro.crear(don, { pose: reg.acierto ? "aconsejando" : "explicando", hervor: false });
      dons.push(dp);
      dp.hablar(true); later(function () { dp.hablar(false); }, 2400);
      if (sinVidas) { later(ctx.alSinVidas, 2600); return; }
      ponerSiguiente(restaurando);
    }
    function ponerSiguiente(restaurando) {
      var ultima = J.actual >= lista.length - 1;
      var sig = DDH.boton(ultima ? "Terminar la ronda" : "Siguiente desafío", { icono: "flecha", estilo: "amarillo", clase: "boton-grande ds-siguiente", alClic: siguiente });
      var fila = el("div", { class: "en-acciones" }, [sig]);
      zona.appendChild(fila);
      if (!restaurando) verAbajo(fila);
    }
    function siguiente() {
      if (!est.resuelto || sinVidas) return;
      if (J.actual < lista.length - 1) {
        J.actual++; DDH.guardarPartida(); DDH.sonar("pagina");
        mostrar();
        try { ctx.pagina.scrollTo({ top: 0, behavior: "smooth" }); } catch (x) { ctx.pagina.scrollTop = 0; }
      } else {
        R.rondas[ronda].fin = new Date().toISOString();
        DDH.guardarPartida();
        ctx.alCompletarRonda();
      }
    }

    /* =======================================================
       MODALIDAD A · COMPLETAR
       ======================================================= */
    var A = {};
    function montarA() {
      var ref = DDH.refranPorId(it.ref);
      var frases = {
        fragmento: "«" + it.inicio + "…» ¿Cómo era que terminaba?",
        arrastrar: "¡Se me borraron unas palabras del refrán! ¿Me ayudas?",
        ordenar: "¡Se me desordenó el refrán! Ponlo en orden, porfa.",
        opciones: "Me falta una palabra… ¿cuál era?"
      };
      var dos = el("div", { class: "ds-dos" }); zona.appendChild(dos);
      dos.appendChild(vinetaPersonaje(azItem("e").uno(["plaza", "cocina", "feria", "sala", "almacen", "campo"]), it.quien, est.resuelto ? "feliz" : "preocupado", "explica", frases[pl.mec], NOMBRE_MEC[pl.mec]));
      var cont = el("div", { class: "ds-panel" });
      dos.appendChild(cont);
      A = { cont: cont, ref: ref };
      if (pl.mec === "fragmento") aFragmento();
      else if (pl.mec === "opciones") aOpciones();
      else aArrastre(pl.mec);
    }

    // A1 · Elegir el fragmento final
    function aFragmento() {
      var cont = A.cont;
      cont.appendChild(el("p", { class: "ds-refran-linea" }, [el("span", { text: it.inicio + " " }), el("span", { class: "ds-hueco-largo", text: est.resuelto ? it.final : "…" })]));
      var ops = J.orden[pl.id] || (J.orden[pl.id] = azItem("o").mezclar([it.final].concat(it.finales)));
      var cajas = el("div", { class: "ds-opciones" });
      var elegida = null;
      ops.forEach(function (t, i) {
        var b = el("button", { type: "button", class: "ds-tarjeta", "data-letra": "ABCD"[i], text: t });
        if (est.malas.indexOf(t) !== -1) { b.classList.add("incorrecta"); b.disabled = true; }
        if (est.descartes.indexOf(t) !== -1) { b.classList.add("eliminada"); b.disabled = true; }
        if (est.resuelto) { b.disabled = true; if (t === it.final) b.classList.add("correcta"); }
        b.addEventListener("click", function () {
          if (fase !== "juego" || b.disabled) return;
          elegida = t; DDH.sonar("carta");
          DDH.$$(".ds-tarjeta", cajas).forEach(function (x) { x.classList.toggle("elegida", x === b); });
          cont.querySelector(".ds-hueco-largo").textContent = t;
          cont.querySelector(".ds-hueco-largo").classList.add("lleno");
          habilitar(true);
        });
        cajas.appendChild(b);
      });
      cont.appendChild(cajas);
      A.descartar = function () {
        var c = DDH.$$(".ds-tarjeta", cajas).filter(function (x) { return !x.disabled && x.textContent !== it.final; });
        if (c.length <= 1) return false;
        var x = DDH.azar.uno(c); est.descartes.push(x.textContent); x.classList.add("eliminada"); x.disabled = true; x.classList.remove("elegida");
        if (elegida === x.textContent) { elegida = null; habilitar(false); }
        return true;
      };
      if (est.resuelto) return;
      cont.appendChild(barraConfirmar("Confirmar", function () {
        if (!elegida) return;
        var ok = elegida === it.final;
        var r = registrarIntento(ok, elegida);
        var b = DDH.$$(".ds-tarjeta", cajas).filter(function (x) { return x.textContent === elegida; })[0];
        if (r === "bien") { b.classList.remove("elegida"); b.classList.add("correcta"); animarRefran(cont); DDH.$$(".ds-tarjeta", cajas).forEach(function (x) { x.disabled = true; }); fase = "resuelto"; later(function () { cerrar(false); }, 900); return; }
        est.malas.push(elegida); b.classList.remove("elegida"); b.classList.add("incorrecta"); b.disabled = true;
        cont.querySelector(".ds-hueco-largo").textContent = "…"; cont.querySelector(".ds-hueco-largo").classList.remove("lleno");
        elegida = null; habilitar(false); actualizarFichas();
        if (r === "fin") revelarA(cont, cajas);
      }));
    }

    // A4 · Opciones en el espacio
    function aOpciones() {
      var cont = A.cont;
      var palabra = it.huecos[0];
      var partes = A.ref.texto.split(new RegExp("(^|[\\s,¿¡«])(" + palabra + ")(?=[\\s,.!?»]|$)"));
      // partes: [antes, sep, palabra, después]
      var linea = el("p", { class: "ds-refran-linea" });
      linea.appendChild(document.createTextNode(partes[0] + (partes[1] || "")));
      var hueco = el("button", { type: "button", class: "ds-desplegable", "aria-haspopup": "listbox", "aria-expanded": "false", text: est.resuelto ? palabra : "▾ elige" });
      linea.appendChild(hueco);
      linea.appendChild(document.createTextNode(partes.slice(3).join("")));
      cont.appendChild(linea);
      var ops = J.orden[pl.id] || (J.orden[pl.id] = azItem("o").mezclar([palabra, it.palabras[0], it.palabras[1]]));
      var menu = el("div", { class: "ds-menu", role: "listbox", hidden: true });
      var elegida = null;
      ops.forEach(function (t) {
        var b = el("button", { type: "button", role: "option", class: "ds-menu-op", text: t });
        if (est.malas.indexOf(t) !== -1 || est.descartes.indexOf(t) !== -1) { b.disabled = true; b.classList.add(est.malas.indexOf(t) !== -1 ? "incorrecta" : "eliminada"); }
        b.addEventListener("click", function () {
          if (fase !== "juego" || b.disabled) return;
          elegida = t; hueco.textContent = t; hueco.classList.add("lleno");
          menu.hidden = true; hueco.setAttribute("aria-expanded", "false");
          DDH.sonar("clic"); habilitar(true);
        });
        menu.appendChild(b);
      });
      hueco.addEventListener("click", function () {
        if (fase !== "juego") return;
        menu.hidden = !menu.hidden; hueco.setAttribute("aria-expanded", menu.hidden ? "false" : "true"); DDH.sonar("papel");
      });
      cont.appendChild(menu);
      if (!est.resuelto) { menu.hidden = false; hueco.setAttribute("aria-expanded", "true"); }
      A.descartar = function () {
        var c = DDH.$$(".ds-menu-op", menu).filter(function (x) { return !x.disabled && x.textContent !== palabra; });
        if (c.length <= 1) return false;
        var x = DDH.azar.uno(c); est.descartes.push(x.textContent); x.disabled = true; x.classList.add("eliminada");
        if (elegida === x.textContent) { elegida = null; hueco.textContent = "▾ elige"; hueco.classList.remove("lleno"); habilitar(false); }
        return true;
      };
      if (est.resuelto) { hueco.classList.add("correcta"); hueco.disabled = true; return; }
      cont.appendChild(barraConfirmar("Confirmar", function () {
        if (!elegida) return;
        var r = registrarIntento(elegida === palabra, elegida);
        if (r === "bien") { hueco.classList.add("correcta"); hueco.disabled = true; menu.hidden = true; animarRefran(cont); fase = "resuelto"; later(function () { cerrar(false); }, 900); return; }
        est.malas.push(elegida);
        DDH.$$(".ds-menu-op", menu).forEach(function (x) { if (x.textContent === elegida) { x.disabled = true; x.classList.add("incorrecta"); } });
        hueco.classList.add("sacude"); setTimeout(function () { hueco.classList.remove("sacude"); }, 450);
        hueco.textContent = "▾ elige"; hueco.classList.remove("lleno"); elegida = null; habilitar(false); actualizarFichas();
        menu.hidden = false;
        if (r === "fin") { hueco.textContent = palabra; hueco.classList.add("correcta", "revelada"); hueco.disabled = true; menu.hidden = true; fase = "resuelto"; later(function () { cerrar(false); }, 1100); }
      }));
    }

    // A2 / A3 · Arrastrar palabras u ordenar segmentos (con alternativa táctil)
    function aArrastre(mec) {
      var cont = A.cont;
      var esperado = mec === "ordenar" ? it.segmentos.slice() : it.huecos.slice();
      var linea = el("p", { class: "ds-refran-linea ds-linea-" + mec });
      var slots = [];
      if (mec === "ordenar") {
        esperado.forEach(function (s, i) { var h = el("span", { class: "ds-hueco", "data-i": i, tabindex: "0", role: "button", "aria-label": "Espacio " + (i + 1) }); slots.push(h); linea.appendChild(h); });
      } else {
        var texto = A.ref.texto, pos = 0;
        esperado.forEach(function (pal, i) {
          var re = new RegExp("(^|[\\s,¿¡«])(" + pal + ")(?=[\\s,.!?»]|$)");
          var resto = texto.slice(pos), m = re.exec(resto);
          var corte = pos + m.index + m[1].length;
          linea.appendChild(document.createTextNode(texto.slice(pos, corte)));
          var h = el("span", { class: "ds-hueco", "data-i": i, tabindex: "0", role: "button", "aria-label": "Espacio " + (i + 1) });
          slots.push(h); linea.appendChild(h);
          pos = corte + pal.length;
        });
        linea.appendChild(document.createTextNode(texto.slice(pos)));
      }
      cont.appendChild(linea);
      cont.appendChild(el("p", { class: "ds-ayuda-gesto", text: "Arrastra las tarjetas a los espacios, o tócalas para ponerlas en orden. Toca un espacio lleno para devolver la tarjeta." }));
      var banco = el("div", { class: "ds-banco" });
      var fichasTexto = J.orden[pl.id] || (J.orden[pl.id] = azItem("o").mezclar(mec === "ordenar" ? it.segmentos.slice() : it.huecos.concat(it.palabras)));
      var colocadas = slots.map(function () { return null; });   // índice de ficha
      var chips = fichasTexto.map(function (t, i) {
        var c = el("button", { type: "button", class: "ds-ficha", "data-i": i, text: t });
        c.style.setProperty("--g", ((i * 37) % 9 - 4) + "deg");
        banco.appendChild(c);
        return c;
      });
      cont.appendChild(banco);

      function pintar() {
        slots.forEach(function (h, i) {
          var f = colocadas[i];
          h.textContent = f === null ? "" : fichasTexto[f];
          h.classList.toggle("lleno", f !== null);
          h.classList.toggle("fijo", est.fijos.indexOf(i) !== -1);
        });
        chips.forEach(function (c, i) { c.classList.toggle("usada", colocadas.indexOf(i) !== -1); c.disabled = colocadas.indexOf(i) !== -1 || est.descartes.indexOf(i) !== -1 || fase !== "juego"; c.classList.toggle("eliminada", est.descartes.indexOf(i) !== -1); });
        habilitar(fase === "juego" && colocadas.every(function (x) { return x !== null; }));
      }
      function poner(fi, si) {
        if (fase !== "juego") return;
        if (si === undefined || si === null) si = colocadas.indexOf(null);
        if (si < 0 || est.fijos.indexOf(si) !== -1) return;
        var antes = colocadas.indexOf(fi); if (antes !== -1) colocadas[antes] = null;
        colocadas[si] = fi;
        DDH.sonar("carta");
        slots[si].classList.remove("cae"); void slots[si].offsetWidth; slots[si].classList.add("cae");
        pintar();
      }
      slots.forEach(function (h, i) {
        function quitar() { if (fase !== "juego" || est.fijos.indexOf(i) !== -1 || colocadas[i] === null) return; colocadas[i] = null; DDH.sonar("papel"); pintar(); }
        h.addEventListener("click", quitar);
        h.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); quitar(); } });
      });
      chips.forEach(function (c, i) { arrastrable(c, function () { poner(i); }, function (destino) { poner(i, destino ? +destino.getAttribute("data-i") : null); }); });
      // restaurar fijos
      est.fijos.forEach(function (si) { colocadas[si] = fichasTexto.indexOf(esperado[si]); });
      if (est.resuelto) { esperado.forEach(function (t, si) { colocadas[si] = fichasTexto.indexOf(t); }); }
      A.descartar = function () {
        if (mec === "ordenar") {
          if (esperado.length - est.fijos.length < 3) return false;
          // fija el primer segmento que aún no está bien puesto
          for (var si = 0; si < esperado.length; si++) {
            if (est.fijos.indexOf(si) === -1) {
              var fi = fichasTexto.indexOf(esperado[si]);
              var otro = colocadas.indexOf(fi); if (otro !== -1) colocadas[otro] = null;
              colocadas[si] = fi; est.fijos.push(si); pintar(); return true;
            }
          }
          return false;
        }
        var libres = chips.map(function (c, i) { return i; }).filter(function (i) { return esperado.indexOf(fichasTexto[i]) === -1 && est.descartes.indexOf(i) === -1; });
        if (libres.length < 2) return false;
        var x = DDH.azar.uno(libres); est.descartes.push(x);
        var donde = colocadas.indexOf(x); if (donde !== -1) colocadas[donde] = null;
        pintar(); return true;
      };
      if (!est.resuelto) {
        cont.appendChild(barraConfirmar("Confirmar", function () {
          if (colocadas.some(function (x) { return x === null; })) return;
          var resp = colocadas.map(function (f) { return fichasTexto[f]; });
          var ok = resp.every(function (t, i) { return t === esperado[i]; });
          var r = registrarIntento(ok, resp.join(" | "));
          if (r === "bien") { slots.forEach(function (h) { h.classList.add("correcta"); }); fase = "resuelto"; pintar(); animarRefran(cont); later(function () { cerrar(false); }, 900); return; }
          // marcar errores: las bien puestas quedan fijas, las mal puestas vuelven al banco
          slots.forEach(function (h, i) {
            if (resp[i] === esperado[i]) { if (est.fijos.indexOf(i) === -1) est.fijos.push(i); }
            else { h.classList.add("mal"); (function (hh) { setTimeout(function () { hh.classList.remove("mal"); }, 700); })(h); colocadas[i] = null; }
          });
          actualizarFichas(); pintar();
          if (r === "fin") { esperado.forEach(function (t, si) { colocadas[si] = fichasTexto.indexOf(t); }); slots.forEach(function (h) { h.classList.add("correcta", "revelada"); }); fase = "resuelto"; pintar(); later(function () { cerrar(false); }, 1100); }
        }));
      }
      pintar();
    }

    function revelarA(cont, cajas) {
      DDH.$$(".ds-tarjeta", cajas).forEach(function (x) { x.disabled = true; if (x.textContent === it.final) x.classList.add("correcta", "revelada"); });
      var h = cont.querySelector(".ds-hueco-largo"); if (h) { h.textContent = it.final; h.classList.add("lleno"); }
      fase = "resuelto";
      later(function () { cerrar(false); }, 1100);
    }
    function animarRefran(cont) {
      var l = cont.querySelector(".ds-refran-linea");
      if (l) { l.classList.remove("celebra"); void l.offsetWidth; l.classList.add("celebra"); }
    }
    function actualizarFichas() {
      if (!accion) return;
      var viejo = accion.querySelector(".en-intentos-txt");
      if (viejo) viejo.replaceWith(fichas());
    }

    /* Arrastre con puntero (mouse y toque) + toque simple */
    function arrastrable(chip, alTocar, alSoltar) {
      var inicio = null, fantasma = null, moviendo = false, id = null;
      chip.addEventListener("pointerdown", function (ev) {
        if (chip.disabled || fase !== "juego" || (ev.button && ev.button > 0)) return;
        inicio = { x: ev.clientX, y: ev.clientY }; moviendo = false; id = ev.pointerId;
        try { chip.setPointerCapture(id); } catch (x) {}
      });
      chip.addEventListener("pointermove", function (ev) {
        if (!inicio || ev.pointerId !== id) return;
        var dx = ev.clientX - inicio.x, dy = ev.clientY - inicio.y;
        if (!moviendo && Math.sqrt(dx * dx + dy * dy) > 8) {
          moviendo = true;
          fantasma = chip.cloneNode(true); fantasma.classList.add("ds-fantasma");
          var r = chip.getBoundingClientRect();
          fantasma.style.width = r.width + "px";
          document.body.appendChild(fantasma);
          chip.classList.add("levantada");
        }
        if (moviendo) {
          fantasma.style.left = ev.clientX + "px"; fantasma.style.top = ev.clientY + "px";
          DDH.$$(".ds-hueco.sobre").forEach(function (h) { h.classList.remove("sobre"); });
          var d = destinoEn(ev.clientX, ev.clientY); if (d) d.classList.add("sobre");
        }
      });
      function fin(ev, cancelado) {
        if (!inicio || ev.pointerId !== id) return;
        var eraMov = moviendo;
        var d = eraMov && !cancelado ? destinoEn(ev.clientX, ev.clientY) : null;
        if (fantasma) { fantasma.remove(); fantasma = null; }
        chip.classList.remove("levantada");
        DDH.$$(".ds-hueco.sobre").forEach(function (h) { h.classList.remove("sobre"); });
        inicio = null; moviendo = false;
        if (cancelado) return;
        if (eraMov) { if (d) alSoltar(d); }
        else alTocar();
      }
      chip.addEventListener("pointerup", function (ev) { fin(ev, false); });
      chip.addEventListener("pointercancel", function (ev) { fin(ev, true); });
      chip.addEventListener("click", function (ev) { ev.preventDefault(); });
      chip.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); alTocar(); } });
    }
    function destinoEn(x, y) {
      var n = document.elementFromPoint(x, y);
      while (n && n !== document.body) { if (n.classList && n.classList.contains("ds-hueco")) return n; n = n.parentNode; }
      return null;
    }

    /* =======================================================
       MODALIDAD B · CORREGIR
       ======================================================= */
    function montarB() {
      var frase = it.frase.join(" ");
      var dos = el("div", { class: "ds-dos" }); zona.appendChild(dos);
      dos.appendChild(vinetaPersonaje(it.esc, it.quien, est.resuelto ? "feliz" : "picaro", "explica", "Como dice el dicho: «" + frase + "».", it.contexto));
      var cont = el("div", { class: "ds-panel" });
      dos.appendChild(cont);
      cont.appendChild(el("p", { class: "ds-paso", html: "<b>1.</b> Toca la parte del refrán que está <b>equivocada</b>." }));
      var linea = el("p", { class: "ds-refran-linea ds-tokens" });
      var tokens = it.frase.map(function (t, i) {
        var b = el("button", { type: "button", class: "ds-token", text: t, "data-i": i });
        linea.appendChild(b);
        linea.appendChild(document.createTextNode(" "));
        return b;
      });
      cont.appendChild(linea);
      var paso2 = el("div", { class: "ds-paso2", hidden: true });
      paso2.appendChild(el("p", { class: "ds-paso", html: "<b>2.</b> ¿Por cuál la cambias?" }));
      var ops = J.orden[pl.id] || (J.orden[pl.id] = azItem("o").mezclar(it.opciones.slice()));
      var cajas = el("div", { class: "ds-opciones" });
      var tok = null, opc = null;
      var botonesOp = ops.map(function (t, i) {
        var b = el("button", { type: "button", class: "ds-tarjeta", "data-letra": "ABCD"[i], text: t });
        if (est.descartes.indexOf(t) !== -1) { b.disabled = true; b.classList.add("eliminada"); }
        b.addEventListener("click", function () {
          if (fase !== "juego" || b.disabled) return;
          opc = t; DDH.sonar("carta");
          botonesOp.forEach(function (x) { x.classList.toggle("elegida", x === b); });
          if (tok !== null) tokens[tok].textContent = t;
          habilitar(tok !== null);
        });
        cajas.appendChild(b); return b;
      });
      paso2.appendChild(cajas);
      cont.appendChild(paso2);

      tokens.forEach(function (b, i) {
        if ((est.okTokens || []).indexOf(i) !== -1) { b.classList.add("valida"); b.disabled = true; }
        b.addEventListener("click", function () {
          if (fase !== "juego" || b.disabled) return;
          if (it.variantes && it.variantes[i]) {
            // variante legítima: se explica y no se penaliza
            b.classList.add("valida"); b.disabled = true;
            est.okTokens = (est.okTokens || []).concat([i]);
            R.variantesConsultadas++;
            DDH.sonar("ayuda");
            dlg.decir(it.variantes[i] + " Busca otra parte.", { pose: "aconsejando" });
            return;
          }
          if (tok !== null) tokens[tok].textContent = it.frase[tok];
          tok = i; DDH.sonar("clic");
          tokens.forEach(function (x) { x.classList.toggle("elegido", x === b); });
          if (opc !== null) b.textContent = opc;
          paso2.hidden = false; verAbajo(paso2);
          habilitar(opc !== null);
        });
      });
      A.descartar = function () {
        var c = botonesOp.filter(function (x) { return !x.disabled && it.aceptadas.indexOf(x.textContent) === -1; });
        if (c.length < 2) return false;
        var x = DDH.azar.uno(c); est.descartes.push(x.textContent); x.disabled = true; x.classList.add("eliminada"); x.classList.remove("elegida");
        if (opc === x.textContent) { opc = null; if (tok !== null) tokens[tok].textContent = it.frase[tok]; habilitar(false); }
        return true;
      };
      if (est.resuelto) { mostrarCorreccion(tokens); return; }
      cont.appendChild(barraConfirmar("Confirmar corrección", function () {
        if (tok === null || opc === null) return;
        var ok = tok === it.mal && it.aceptadas.indexOf(opc) !== -1;
        var r = registrarIntento(ok, { fragmento: tok, texto: it.frase[tok], reemplazo: opc });
        if (r === "bien") { tokens[tok].classList.remove("elegido"); tokens[tok].classList.add("correcta"); tokens.forEach(function (x) { x.disabled = true; }); botonesOp.forEach(function (x) { x.disabled = true; }); fase = "resuelto"; animarRefran(cont); later(function () { cerrar(false); }, 900); return; }
        // error: explicar qué falló
        if (tok !== it.mal) {
          tokens[tok].textContent = it.frase[tok];
          tokens[tok].classList.add("mal"); (function (t) { setTimeout(function () { t.classList.remove("mal"); }, 800); })(tokens[tok]);
          dlg.decir("Esa parte estaba bien. El error está en otra parte del refrán." + (r === "otra" ? " Te queda un intento." : ""), { pose: "pensando" });
        } else {
          botonesOp.forEach(function (x) { if (x.textContent === opc) { x.disabled = true; x.classList.add("incorrecta"); x.classList.remove("elegida"); } });
          tokens[tok].textContent = it.frase[tok];
          dlg.decir("¡Encontraste la parte equivocada! Pero ese reemplazo no calza." + (r === "otra" ? " Te queda un intento." : ""), { pose: "pensando" });
        }
        tokens.forEach(function (x) { x.classList.remove("elegido"); });
        botonesOp.forEach(function (x) { x.classList.remove("elegida"); });
        tok = null; opc = null; habilitar(false); actualizarFichas();
        if (r === "fin") { mostrarCorreccion(tokens); fase = "resuelto"; later(function () { cerrar(false); }, 1100); }
      }));
    }
    function mostrarCorreccion(tokens) {
      tokens.forEach(function (x, i) { x.disabled = true; x.textContent = i === it.mal ? it.aceptadas[0] : it.frase[i]; if (i === it.mal) x.classList.add("correcta", "revelada"); });
    }

    /* =======================================================
       MODALIDAD C · APLICAR
       ======================================================= */
    function montarC() {
      var base = DDH.Historieta.reparto(it.reparto, DDH.Historieta.hash(it.id) + e.semilla, J.orden[pl.id + "h"]);
      var az = azItem("c");
      var tira = el("div", { class: "en-tira n" + it.problema.length });
      zona.appendChild(tira);
      var resto = el("div", { class: "ds-panel ds-panel-c" });
      zona.appendChild(resto);
      var n = 0;
      function vineta(v, sinAnim) { n++; return DDH.Historieta.dibujar(v, { id: it.id }, base, az, n, { sinAnim: sinAnim }); }

      if (est.resuelto) {
        it.problema.forEach(function (v) { tira.appendChild(vineta(v, true)); });
        (est.elecciones || []).forEach(function (ref) { consecuencia(ref, true); });
        if (!est.elecciones || !est.elecciones.some(function (r) { return r === it.ref; })) consecuencia(it.ref, true, true);
        return;
      }
      var k = 0;
      function sigProblema() {
        tira.appendChild(vineta(it.problema[k])); k++;
        DDH.sonar("pagina");
        resto.innerHTML = "";
        if (k < it.problema.length) {
          var b = DDH.boton("Siguiente viñeta", { icono: "flecha", estilo: "amarillo", alClic: sigProblema });
          var fila = el("div", { class: "en-acciones" }, [b]); resto.appendChild(fila); verAbajo(fila);
        } else later(pregunta, 800);
      }
      sigProblema();

      function pregunta() {
        if (fase !== "juego") return;
        var caja = el("div", { class: "en-pregunta aparece ds-preg-c" });
        caja.appendChild(el("h2", { class: "en-preg-titulo", text: it.pregunta }));
        var ops = J.orden[pl.id] || (J.orden[pl.id] = azItem("o").mezclar(it.opciones.map(function (x) { return x.ref; })));
        var lista2 = el("div", { class: "en-alternativas ds-alt-c" });
        var elegida = null, bots = [];
        ops.forEach(function (rid, i) {
          var b = el("button", { type: "button", class: "alternativa en-alt", "data-letra": "ABC"[i], "data-id": rid }, [el("span", { text: "«" + DDH.refranPorId(rid).texto + "»" })]);
          if ((est.elecciones || []).indexOf(rid) !== -1) { b.disabled = true; b.classList.add("incorrecta"); }
          if (est.descartes.indexOf(rid) !== -1) { b.disabled = true; b.classList.add("eliminada"); }
          b.addEventListener("click", function () {
            if (b.disabled || fase !== "juego") return;
            elegida = rid; DDH.sonar("clic");
            bots.forEach(function (x) { x.classList.toggle("elegida", x === b); });
            habilitar(true);
          });
          bots.push(b); lista2.appendChild(b);
        });
        caja.appendChild(lista2);
        caja.appendChild(barraConfirmar("Dar este consejo", function () {
          if (!elegida) return;
          est.elecciones = (est.elecciones || []).concat([elegida]);
          var ok = elegida === it.ref;
          var r = registrarIntento(ok, elegida);
          caja.remove(); accion = null;
          fase = "consecuencia";
          consecuencia(elegida, false, false, function () {
            if (r === "bien") { fase = "resuelto"; cerrar(false); }
            else if (r === "otra") { fase = "juego"; pregunta(); }
            else { consecuencia(it.ref, false, true, function () { fase = "resuelto"; cerrar(false); }); }
          });
        }));
        resto.appendChild(caja);
        A.descartar = function () {
          var c = bots.filter(function (x) { return !x.disabled && x.getAttribute("data-id") !== it.ref; });
          if (c.length <= 1) return false;
          var x = DDH.azar.uno(c); est.descartes.push(x.getAttribute("data-id")); x.disabled = true; x.classList.add("eliminada"); x.classList.remove("elegida");
          if (elegida === x.getAttribute("data-id")) { elegida = null; habilitar(false); }
          return true;
        };
        dlg.decir(it.pregunta + " Elige un refrán y la historia seguirá según tu consejo.", { pose: "pensando" });
        later(function () { try { caja.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (x) {} }, 100);
      }

      function consecuencia(ref, sinAnim, esCorrectaRevelada, alTerminar) {
        var op = it.opciones.filter(function (x) { return x.ref === ref; })[0];
        var bloque = el("div", { class: "ds-desenlace " + (op.bueno ? "bueno" : "malo") + (esCorrectaRevelada ? " revelado" : "") });
        bloque.appendChild(el("div", { class: "ds-desenlace-titulo" }, [
          el("span", { class: "cartucho", text: esCorrectaRevelada ? "Así terminaba con el buen consejo…" : "Tu consejo: «" + DDH.refranPorId(ref).texto + "»" })
        ]));
        var t2 = el("div", { class: "en-tira n" + op.vinetas.length });
        bloque.appendChild(t2);
        resto.appendChild(bloque);
        if (sinAnim) { op.vinetas.forEach(function (v) { t2.appendChild(vineta(v, true)); }); sellar(); if (alTerminar) alTerminar(); return; }
        var j = 0;
        (function paso() {
          if (!vivo) return;
          var c = vineta(op.vinetas[j]); t2.appendChild(c); j++;
          DDH.sonar("pagina");
          try { c.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (x) {}
          if (j < op.vinetas.length) later(paso, 1700);
          else later(function () { sellar(); if (alTerminar) alTerminar(); }, 1500);
        })();
        function sellar() {
          bloque.appendChild(el("span", { class: "ds-sello-final " + (op.bueno ? "ok" : "mal"), text: op.bueno ? "¡BUEN CONSEJO!" : "¡MAL CONSEJO!" }));
        }
      }
    }

    /* ---------- Ayudas ---------- */
    function usarAyuda(a) {
      if (!it || est.resuelto) { dlg.decir("Este desafío ya está resuelto. Guarda la ayuda para el siguiente.", { pose: "aconsejando" }); return false; }
      if (a.clave === "pista") {
        R.ayudas.pista++; reg.ayudas++;
        dlg.decir("Pista: " + it.pista, { pose: "aconsejando" }); DDH.guardarPartida(); return true;
      }
      if (a.clave === "descarte") {
        if (fase !== "juego" || !A.descartar) { dlg.decir("Espera a que aparezcan las alternativas y después usa las tijeras.", { pose: "sorprendido" }); return false; }
        var ok = A.descartar();
        if (!ok) { dlg.decir("Aquí ya no hay nada que recortar. ¡Tú puedes!", { pose: "aconsejando" }); return false; }
        R.ayudas.descarte++; reg.ayudas++;
        DDH.sonar("papel"); DDH.lanzarOnomatopeya(ctx.pagina, "¡ZAS!", { x: 50, y: 50 });
        dlg.decir(pl.tipo === "A" && pl.mec === "ordenar" ? "¡Zas! Dejé un trozo del refrán en su lugar." : "¡Zas! Recorté una opción que no corresponde.", { pose: "senalando" });
        DDH.guardarPartida(); return true;
      }
      if (a.clave === "herradura") {
        if (e.protegido) { dlg.decir("Ya tienes una herradura puesta. ¡No seas tan supersticioso!", { pose: "riendose" }); return false; }
        e.protegido = true; R.ayudas.herradura++;
        dlg.decir("¡La herradura de la suerte! Si fallas los dos intentos, no se marchitará tu copihue.", { pose: "celebrando" });
        DDH.guardarPartida(); return true;
      }
      if (a.clave === "comodin") {
        if (fase !== "juego") { dlg.decir("Espera a que aparezca la pregunta y después abro el Refranero.", { pose: "sorprendido" }); return false; }
        R.ayudas = R.ayudas || {}; R.ayudas.comodin = (R.ayudas.comodin || 0) + 1; reg.ayudas++;
        est.resuelto = true; reg.resuelto = true; reg.acierto = 0; reg.asistido = true;
        DDH.Recompensas.alResolver(0, true);
        DDH.guardarPartida();
        mostrar();
        dlg.decir("Abrí el Refranero y ahí está la respuesta. Este desafío queda como resuelto con ayuda.", { pose: "explicando" });
        return true;
      }
      return false;
    }

    /* ---------- Modo docente ---------- */
    function panelDocente() {
      var p = el("div", { class: "jp-docente" }, [el("strong", { text: "Docente: " })]);
      p.appendChild(DDH.boton("Ver respuesta", { clase: "jp-b", alClic: function () {
        var t = pl.tipo === "A" ? (pl.mec === "fragmento" ? it.final : pl.mec === "opciones" ? it.huecos[0] : (pl.mec === "ordenar" ? it.segmentos.join(" / ") : it.huecos.join(", "))) :
          pl.tipo === "B" ? it.frase[it.mal] + " → " + it.aceptadas.join(" o ") : DDH.refranPorId(it.ref).texto;
        dlg.decir("Respuesta: " + t, { pose: "senalando", instantaneo: true });
      } }));
      contenedor.appendChild(p);
    }

    mostrar();
    if (DDH.docente) panelDocente();
    tic();

    return {
      usarAyuda: usarAyuda,
      reanudar: function () { if (!sinVidas) return; sinVidas = false; ponerSiguiente(false); },
      destruir: function () { vivo = false; timers.forEach(clearTimeout); clearTimeout(tReloj); dons.forEach(function (d) { d.destruir(); }); if (ro) ro.disconnect(); },
      reiniciarRonda: function () {
        R.reintentos = (R.reintentos || 0) + 1;
        J.actual = 0;
        lista.forEach(function (p) { delete J.estado[p.id]; delete J.orden[p.id]; if (R.desafios[p.id]) { R.desafios[p.id].resuelto = false; R.desafios[p.id].acierto = null; } });
        DDH.guardarPartida();
      }
    };
  }

  DDH.JuegoDesafios = {
    montar: montar,
    plan: plan,
    cantidad: function (e, r) { return plan(e)[r - 1].length; }
  };
})();
;

/* ===== js/escenas/cierre.js ===== */
/* =========================================================
   Del dicho al hecho · escenas/cierre.js
   Despedida de Don Peiro y pantalla final de resultados:
   nota final, porcentaje de logro, nota por habilidad,
   gráfico de desempeño, aciertos, errores, tiempo, etapas,
   sellos, monedas y retroalimentación pedagógica.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var el = DDH.el;

  var APERTURAS = [
    ["¡Llegamos a la última página de la revista!", "Me voy a descansar a la sombrita del parrón, que el refranero pesa más que un saco de papas."],
    ["¡Uf! ¡Qué aventura más buena!", "Ahora sabes más dichos que la señora Juanita, y eso que ella tiene un dicho para cada tomate."],
    ["¡Se terminó la función, mi amigo!", "Ojalá uses estos refranes cuando aconsejes a alguien… pero con cuidado, que un refrán mal dicho es peor que una sopaipilla sin zapallo."]
  ];

  function nombre(e) { return ((e.jugador && e.jugador.nombres) || "amigo").split(" ")[0]; }
  function pct(n) { return (Math.round(n * 10) / 10).toFixed(1).replace(".", ",").replace(",0", "") + " %"; }
  function tiempoTotal(e) {
    var r = e.registro || {};
    return ["etapa1", "etapa2", "etapa3"].reduce(function (s, k) { return s + ((r[k] || {}).tiempoMs || 0); }, 0);
  }

  /* ---------------------------------------------------------
     DESPEDIDA
     --------------------------------------------------------- */
  DDH.registrarEscena("despedida", function (pagina) {
    var e = DDH.estado || DDH.continuarPartida();
    if (!e) { setTimeout(function () { DDH.ir("portada", {}, { sinAnimacion: true }); }, 0); return {}; }
    pagina.classList.add("despedida-pagina");
    var vivo = true, timers = [];
    function later(fn, ms) { timers.push(setTimeout(function () { if (vivo) fn(); }, ms)); }
    var ap = APERTURAS[new DDH.Azar(e.semilla + 77).entero(0, APERTURAS.length - 1)];
    var cierre = DDH.humor("despedida", new DDH.Azar(e.semilla + 78));
    var guion = [ap[0], ap[1], cierre.texto];

    var c = el("main", { class: "despedida" });
    var cuadro = el("div", { class: "despedida-cuadro vineta" });
    cuadro.innerHTML = DDH.Escenarios.svg("plaza", { hora: "atardecer", azar: new DDH.Azar(e.semilla + 5) });
    cuadro.appendChild(el("span", { class: "cartucho despedida-cart", text: "Y así, al caer la tarde…" }));
    var don = el("div", { class: "despedida-don" });
    cuadro.appendChild(don);
    var globo = el("div", { class: "globo cola-abajo despedida-globo", "aria-live": "polite" });
    cuadro.appendChild(globo);
    var fin = el("div", { class: "despedida-fin", "aria-hidden": "true", html: DDH.titular(["FIN"], { relleno: "#F4C430", sombra: "#C8312B", ancho: 170 }) });
    cuadro.appendChild(fin);
    c.appendChild(cuadro);
    var bs = el("div", { class: "final-botones despedida-botones" });
    var saltar = DDH.boton("Saltar", { alClic: terminar });
    bs.appendChild(saltar);
    c.appendChild(bs);
    pagina.appendChild(c);

    var dp = DDH.DonPeiro.crear(don, { pose: "saludando" });
    var poses = ["saludando", "riendose", cierre.pose || "aconsejando"];
    var i = 0, listo = false;
    function linea() {
      if (i >= guion.length) { terminar(); return; }
      var t = i === 0 ? guion[0].replace("!", ", " + nombre(e) + "!") : guion[i];
      globo.textContent = t;
      globo.classList.remove("aparece"); void globo.offsetWidth; globo.classList.add("aparece");
      dp.pose(poses[i]); dp.hablar(true);
      DDH.sonar(i === 1 ? "risa" : "papel");
      later(function () { dp.hablar(false); }, 1800);
      i++;
      later(linea, 2400 + t.length * 28);
    }
    function terminar() {
      if (listo) return;
      listo = true;
      timers.forEach(clearTimeout);
      globo.textContent = DDH.azar.uno(["¡Chao, pescao!", "¡Nos vemos, compadre!", "¡Hasta la vista, refranista!"]);
      dp.pose("saludando"); dp.hablar(true);
      later(function () { dp.hablar(false); }, 1400);
      fin.classList.add("cae");
      DDH.sonar("sello");
      DDH.confeti(pagina, 50);
      saltar.remove();
      var ver = DDH.boton("Ver mis resultados", { icono: "estrella", estilo: "amarillo", clase: "boton-grande llama", alClic: function () { DDH.ir("resultados"); } });
      bs.appendChild(ver);
      try { ver.focus({ preventScroll: true }); } catch (x) {}
    }
    return {
      alMostrar: function () { later(linea, 500); },
      limpiar: function () { vivo = false; timers.forEach(clearTimeout); dp.destruir(); }
    };
  });

  /* ---------------------------------------------------------
     GRÁFICO DE DESEMPEÑO (barras horizontales, una serie)
     --------------------------------------------------------- */
  function grafico(hab) {
    var W = 640, fila = 46, top = 26, izq = 168, der = 64, H = top + hab.length * fila + 26;
    var ancho = W - izq - der;
    var x = function (p) { return izq + (ancho * p) / 100; };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="grafico-hab" role="img" aria-labelledby="graf-tit graf-desc">' +
      '<title id="graf-tit">Porcentaje de logro por habilidad</title><desc id="graf-desc">' +
      DDH.esc(hab.map(function (h) { return h.corto + ": " + pct(h.porcentaje); }).join("; ")) + ". Línea de exigencia en 60 %.</desc>";
    // grilla recesiva
    [0, 20, 40, 60, 80, 100].forEach(function (g) {
      s += '<line x1="' + x(g) + '" y1="' + (top - 8) + '" x2="' + x(g) + '" y2="' + (H - 22) + '" stroke="#1E140D" stroke-opacity=".12" stroke-width="1"/>' +
        '<text x="' + x(g) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="12" fill="#5C4A3A" font-family="Rotulo, sans-serif">' + g + "%</text>";
    });
    hab.forEach(function (h, i) {
      var y = top + i * fila, alto = 22, w = Math.max(0, x(h.porcentaje) - izq);
      s += '<g class="gh-fila" tabindex="0"><title>' + DDH.esc(h.nombre + ": " + pct(h.porcentaje) + " de logro · nota " + DDH.Puntaje.formatoNota(h.nota) + " · pondera " + Math.round(h.peso * 100) + " %") + "</title>" +
        '<rect x="0" y="' + (y - 6) + '" width="' + W + '" height="' + (fila - 6) + '" fill="transparent"/>' +
        '<text x="' + (izq - 12) + '" y="' + (y + 10) + '" text-anchor="end" font-size="14" font-weight="700" fill="#1E140D" font-family="Rotulo, sans-serif">' + DDH.esc(h.corto) + "</text>" +
        '<text x="' + (izq - 12) + '" y="' + (y + 25) + '" text-anchor="end" font-size="11" fill="#5C4A3A" font-family="Rotulo, sans-serif">pondera ' + Math.round(h.peso * 100) + " %</text>" +
        '<rect x="' + izq + '" y="' + y + '" width="' + ancho + '" height="' + alto + '" rx="4" fill="#1E140D" fill-opacity=".06"/>' +
        (w > 0 ? '<path class="gh-barra" style="--d:' + i * 120 + 'ms" d="M' + izq + " " + y + " H" + (izq + Math.max(w - 4, 0)) + " Q" + (izq + w) + " " + y + " " + (izq + w) + " " + (y + 4) + " V" + (y + alto - 4) + " Q" + (izq + w) + " " + (y + alto) + " " + (izq + Math.max(w - 4, 0)) + " " + (y + alto) + " H" + izq + 'Z" fill="#2F6690"/>' : "") +
        '<text x="' + (izq + w + 8) + '" y="' + (y + 16) + '" font-size="14" font-weight="700" fill="#1E140D" font-family="Rotulo, sans-serif">' + pct(h.porcentaje) + "</text></g>";
    });
    s += '<line x1="' + x(60) + '" y1="' + (top - 14) + '" x2="' + x(60) + '" y2="' + (H - 22) + '" stroke="#C8312B" stroke-width="2" stroke-dasharray="6 4"/>' +
      '<text x="' + x(60) + '" y="' + (top - 16) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#C8312B" font-family="Rotulo, sans-serif">exigencia 60 %</text>';
    return s + "</svg>";
  }

  /* ---------------------------------------------------------
     RETROALIMENTACIÓN (basada solo en los resultados)
     --------------------------------------------------------- */
  var CONSEJO = {
    interpretacion: {
      alto: "Reconoces con seguridad lo que quieren decir los refranes, más allá de sus palabras literales.",
      medio: "Interpretas bien la mayoría de los refranes. Para afinar, pregúntate qué enseñanza para la vida diaria esconde la imagen de cada uno.",
      bajo: "Te cuesta separar el sentido literal del figurado. Lee la imagen del refrán («el camarón», «la astilla») y piensa a qué situación de personas se parece."
    },
    contexto: {
      alto: "Lees muy bien las situaciones: relacionas lo que hacen y dicen los personajes con el refrán que lo resume.",
      medio: "Comprendes la mayoría de las historietas. Fíjate también en las caras, los objetos y en cómo termina cada historia antes de elegir.",
      bajo: "Conviene leer cada viñeta con más calma y preguntarte qué le pasó al personaje al final: ese desenlace es la clave del refrán."
    },
    completacion: {
      alto: "Recuerdas la forma exacta de los refranes, palabra por palabra.",
      medio: "Recuerdas buena parte de los refranes. Repetirlos en voz alta ayuda a fijar su forma completa.",
      bajo: "Te falta memorizar la forma completa de varios refranes. Léelos en voz alta y fíjate en sus rimas y en su ritmo."
    },
    correccion: {
      alto: "Detectas con precisión cuando un refrán está mal dicho y sabes cómo arreglarlo.",
      medio: "Encuentras la mayoría de los errores. Revisa con cuidado los refranes «mezclados», que juntan dos dichos.",
      bajo: "Cuesta reconocer la parte equivocada. Compara la frase con el refrán original trozo a trozo, y recuerda que algunas variantes son válidas."
    },
    aplicacion: {
      alto: "Usas los refranes para aconsejar con criterio: eliges el que de verdad ayuda al personaje.",
      medio: "Aconsejas bien en varias situaciones. Antes de elegir, piensa qué le conviene hacer al personaje y qué refrán lo recomienda.",
      bajo: "Al aconsejar, se confunden refranes que suenan bien pero no sirven para ese problema. Pregúntate: ¿qué le pasaría si sigue este consejo?"
    }
  };
  function banda(p) { return p >= 85 ? "alto" : p >= 60 ? "medio" : "bajo"; }
  function retro(r) {
    var parrafos = [];
    var ord = r.habilidades.slice().sort(function (a, b) { return b.porcentaje - a.porcentaje; });
    var g = r.porcentaje >= 85 ? "Excelente desempeño: superaste ampliamente la exigencia." :
      r.porcentaje >= 60 ? "Lograste los aprendizajes esperados: superaste el 60 % de exigencia." :
      "Todavía no alcanzas el 60 % de exigencia. Con práctica lo vas a lograr: revisa las recomendaciones.";
    parrafos.push("<b>Resultado general.</b> " + g + " Acertaste " + r.aciertos + " de " + r.totalItems + " desafíos (" + r.primerIntento + " al primer intento y " + r.segundoIntento + " al segundo).");
    if (ord[0].porcentaje > ord[ord.length - 1].porcentaje) {
      parrafos.push("<b>Tu fortaleza:</b> " + ord[0].nombre.toLowerCase() + " (" + pct(ord[0].porcentaje) + "). <b>Para reforzar:</b> " + ord[ord.length - 1].nombre.toLowerCase() + " (" + pct(ord[ord.length - 1].porcentaje) + ").");
    }
    var items = r.habilidades.map(function (h) {
      var detalle = h.primero + " de " + h.items + " al primer intento" + (h.segundo ? ", " + h.segundo + " al segundo" : "") + (h.asistidos ? ", " + h.asistidos + " con el Refranero" : "") + ".";
      return "<li><b>" + h.nombre + " · " + pct(h.porcentaje) + ".</b> " + CONSEJO[h.clave][banda(h.porcentaje)] + " <small>(" + detalle + ")</small></li>";
    });
    if (r.asistidos) parrafos.push("Usaste el Refranero en " + r.asistidos + " desafío(s): aparecen como resueltos con ayuda y no suman puntaje.");
    return { parrafos: parrafos, items: items };
  }
  function repasar(r) {
    var vistos = {}, l = [];
    r.detalle.forEach(function (d) {
      if (d.estado !== "fallido" && d.estado !== "asistido" && d.estado !== "pendiente") return;
      var ref = DDH.refranPorId(d.refran); if (!ref || vistos[ref.id]) return;
      vistos[ref.id] = true; l.push({ ref: ref, estado: d.estado });
    });
    return l.slice(0, 8);
  }

  /* ---------------------------------------------------------
     RESULTADOS FINALES
     --------------------------------------------------------- */
  DDH.registrarEscena("resultados", function (pagina) {
    var e = DDH.estado || DDH.continuarPartida();
    if (!e || !e.plan) { setTimeout(function () { DDH.ir("portada", {}, { sinAnimacion: true }); }, 0); return {}; }
    pagina.classList.add("resultados-pagina", "resultados-f5");
    var primeraVez = !e.terminada;
    var r = DDH.Puntaje.calcular(e);
    var sellosNuevos = [];
    if (primeraVez) {
      e.terminada = true;
      e.fin = new Date().toISOString();
      DDH.Recompensas.registrarPartidaCompleta(e);
      sellosNuevos = DDH.Recompensas.revisarSellos(true, true);
    }
    e.resultado = { nota: r.nota, porcentaje: r.porcentaje, habilidades: r.habilidades.map(function (h) { return { clave: h.clave, porcentaje: h.porcentaje, nota: h.nota }; }), calculado: new Date().toISOString() };
    DDH.guardarPartida();

    var c = el("main", { class: "resultados" });
    var evaluada = e.modo === "evaluada";
    c.appendChild(el("span", { class: "cartucho", text: "Resultados · " + (evaluada ? "Evaluación" : "Práctica") + " · Partida " + e.id }));
    c.appendChild(el("h1", { class: "resultados-titulo", "data-foco": "", html: DDH.titular(["¡REVISTA", "COMPLETA!"], { relleno: "#F4C430", sombra: "#4F8A3C", ancho: 560 }) }));
    var j = (e.jugador && e.jugador.nombres) ? e.jugador : (DDH.memoriaJugador || e.jugador || {});
    c.appendChild(el("p", { class: "resultados-jugador", text: (j.nombres || "") + " " + (j.apellidos || "") + (j.curso ? " · " + j.curso : "") }));

    // Nota final + Don Peiro
    var cab = el("div", { class: "rf-cabecera" });
    var aprobado = r.nota >= 4;
    var sello = el("div", { class: "rf-nota " + (aprobado ? "ok" : "bajo"), role: "group", "aria-label": "Nota final " + DDH.Puntaje.formatoNota(r.nota) + ", logro " + pct(r.porcentaje) }, [
      el("span", { class: "rf-nota-et", text: "Nota final" }),
      el("b", { class: "rf-nota-num", text: DDH.Puntaje.formatoNota(r.nota) }),
      el("span", { class: "rf-nota-pct", text: "Logro " + pct(r.porcentaje) }),
      el("small", { text: "Escala 1,0 a 7,0 · exigencia 60 %" })
    ]);
    cab.appendChild(sello);
    var donCaja = el("div", { class: "rf-don" });
    var desp = DDH.humor("despedida");
    var globo = el("div", { class: "globo cola-izq rf-globo", text: desp.texto });
    cab.appendChild(el("div", { class: "rf-don-bloque" }, [donCaja, globo]));
    c.appendChild(cab);

    // Envío del informe (solo partidas evaluadas)
    if (evaluada) c.appendChild(DDH.Envio.panel(e));
    else c.appendChild(el("section", { class: "envio-panel vineta practica", role: "note" }, [
      el("h2", { text: "Partida de práctica" }),
      el("p", { text: "Esta partida fue de práctica: no genera informe ni nota oficial para tu profesor. Cuando tengas el código de evaluación, elige «Evaluación» al llenar tu cupón." })
    ]));

    // Datos
    var sellosPartida = (e.sellos || []).length;
    var datos = el("div", { class: "resultados-totales rf-datos" });
    [
      { i: "estrella", v: r.aciertos + "/" + r.totalItems, t: "aciertos" },
      { i: "cerrar", v: r.errores, t: "errores confirmados" },
      { i: "reloj", v: DDH.formatoTiempo(tiempoTotal(e)), t: "tiempo empleado" },
      { i: "libro", v: (e.etapasCompletas || []).length + "/3", t: "etapas completadas" },
      { i: "album", v: sellosPartida, t: "sellos ganados" },
      { i: "moneda", v: e.monedasGanadas || 0, t: "monedas obtenidas" }
    ].forEach(function (d) {
      datos.appendChild(el("div", { class: "rt-dato" }, [el("span", { class: "rt-ico", html: DDH.icono(d.i) }), el("b", { text: String(d.v) }), el("span", { text: d.t })]));
    });
    c.appendChild(datos);

    // Desempeño por habilidad
    var hb = el("section", { class: "rf-hab vineta", "aria-labelledby": "rf-hab-t" });
    hb.appendChild(el("h2", { id: "rf-hab-t", text: "Desempeño por habilidad" }));
    hb.appendChild(el("div", { class: "rf-grafico", html: grafico(r.habilidades) }));
    var tabla = '<table class="res-rondas rf-tabla"><caption class="sr-only">Nota por habilidad</caption><thead><tr><th scope="col">Habilidad</th><th scope="col">Pondera</th><th scope="col">1.er int.</th><th scope="col">2.º int.</th><th scope="col">Sin acierto</th><th scope="col">Logro</th><th scope="col">Nota</th></tr></thead><tbody>';
    r.habilidades.forEach(function (h) {
      tabla += "<tr><th scope=\"row\">" + h.nombre + "</th><td>" + Math.round(h.peso * 100) + " %</td><td>" + h.primero + "/" + h.items + "</td><td>" + h.segundo + "</td><td>" + (h.fallidos + h.asistidos + h.pendientes) + (h.asistidos ? " <small>(" + h.asistidos + " con ayuda)</small>" : "") +
        "</td><td>" + pct(h.porcentaje) + '</td><td class="' + (h.nota >= 4 ? "nota-ok" : "nota-bajo") + '"><b>' + DDH.Puntaje.formatoNota(h.nota) + "</b></td></tr>";
    });
    tabla += '</tbody><tfoot><tr><th scope="row">Nota final (promedio ponderado del logro)</th><td>100 %</td><td>' + r.primerIntento + "</td><td>" + r.segundoIntento + "</td><td>" + (r.fallidos + r.asistidos + r.pendientes) + "</td><td>" + pct(r.porcentaje) + '</td><td class="' + (aprobado ? "nota-ok" : "nota-bajo") + '"><b>' + DDH.Puntaje.formatoNota(r.nota) + "</b></td></tr></tfoot></table>";
    hb.appendChild(el("div", { class: "rf-tabla-caja", html: tabla }));
    c.appendChild(hb);

    // Retroalimentación
    var rt = retro(r);
    var fb = el("section", { class: "rf-retro vineta", "aria-labelledby": "rf-retro-t" });
    fb.appendChild(el("h2", { id: "rf-retro-t", text: "Retroalimentación" }));
    rt.parrafos.forEach(function (p) { fb.appendChild(el("p", { html: p })); });
    fb.appendChild(el("ul", { class: "rf-retro-lista", html: rt.items.join("") }));
    var rep = repasar(r);
    fb.appendChild(el("h3", { text: rep.length ? "Refranes para repasar" : "Refranes para repasar: ¡ninguno! Acertaste todos." }));
    if (rep.length) {
      var ul = el("ul", { class: "rf-repasar" });
      rep.forEach(function (x) {
        ul.appendChild(el("li", { html: "<b>«" + DDH.esc(x.ref.texto) + "»</b> " + DDH.esc(x.ref.significado) + (x.estado === "asistido" ? " <small>(resuelto con el Refranero)</small>" : "") }));
      });
      fb.appendChild(ul);
    }
    c.appendChild(fb);

    // Sellos de la partida
    var sl = el("section", { class: "rf-sellos", "aria-labelledby": "rf-sellos-t" });
    var lista = DDH.Recompensas.SELLOS.filter(function (s) { return (e.sellos || []).indexOf(s.id) !== -1; });
    sl.appendChild(el("h2", { id: "rf-sellos-t", text: "Sellos de esta partida · " + lista.length + " de " + DDH.Recompensas.SELLOS.length }));
    var grid = el("ul", { class: "album-grid rf-sellos-grid" });
    lista.forEach(function (s, i) {
      var li = el("li", { class: "album-item" }, [el("div", { class: "album-svg", html: DDH.Recompensas.selloSVG(s, { sufijo: "-res" }) }), el("b", { text: s.nombre }), el("small", { text: s.desc })]);
      li.style.setProperty("--d", i * 90 + "ms");
      grid.appendChild(li);
    });
    if (!lista.length) grid.appendChild(el("li", { class: "rf-sin-sellos", text: "Esta vez no ganaste sellos. ¡En la próxima partida van a caer!" }));
    sl.appendChild(grid);
    c.appendChild(sl);

    var bs = el("div", { class: "final-botones rf-botones" });
    bs.appendChild(DDH.boton("Jugar otra partida", { icono: "flecha", estilo: "amarillo", clase: "boton-grande", sub: "30 desafíos nuevos", alClic: function () {
      // vuelve al cupón: se elige otra vez práctica o evaluación (y el código, si corresponde)
      if (e.jugador && e.jugador.nombres) DDH.memoriaJugador = { nombres: e.jugador.nombres, apellidos: e.jugador.apellidos, curso: e.jugador.curso };
      DDH.ir("registro");
    } }));
    bs.appendChild(DDH.boton("Mi álbum de sellos", { icono: "album", alClic: function () { DDH.Recompensas.abrirAlbum(); } }));
    bs.appendChild(DDH.boton("Ver la despedida", { alClic: function () { DDH.ir("despedida", {}, { direccion: "atras" }); } }));
    bs.appendChild(DDH.boton("Volver a la portada", { icono: "libro", alClic: function () { DDH.ir("portada", {}, { direccion: "atras" }); } }));
    c.appendChild(bs);
    c.appendChild(el("p", { class: "final-nota", text: "La nota considera solo tus respuestas: el tiempo, las monedas, los copihues y los sellos no la modifican." + (evaluada ? " La nota oficial es la que calcula y registra el servidor del liceo." : "") }));
    pagina.appendChild(c);

    var dp = DDH.DonPeiro.crear(donCaja, { pose: desp.pose || "saludando", hervor: false });
    return {
      alMostrar: function () {
        DDH.sonar("exito"); DDH.confeti(pagina, 40);
        dp.hablar(true); setTimeout(function () { dp.hablar(false); }, 2600);
        if (sellosNuevos.length) setTimeout(function () { DDH.Recompensas.mostrarSellos(sellosNuevos); }, 1200);
      },
      limpiar: function () { dp.destruir(); }
    };
  });
})();
;

/* ===== js/escenas/galeria.js ===== */
/* =========================================================
   Del dicho al hecho · escenas/galeria.js
   Galería para el docente: poses de Don Peiro, elenco,
   personajes al azar y escenarios chilenos.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var el = DDH.el;

  DDH.registrarEscena("galeria", function (pagina) {
    var c = el("main", { class: "galeria" });
    pagina.appendChild(c);
    var cab = el("div", { class: "galeria-cabecera" }, [
      el("h1", { "data-foco": "", text: "Galería de personajes" }),
      DDH.boton("Volver a la portada", { icono: "flecha", estilo: "amarillo", alClic: function () { DDH.ir("portada", {}, { direccion: "atras" }); } })
    ]);
    c.appendChild(cab);

    // Don Peiro
    c.appendChild(el("h2", { text: "Don Peiro · poses y expresiones" }));
    var escenario = el("div", { class: "galeria-don vineta" });
    escenario.innerHTML = DDH.Escenarios.svg("campo", { hora: "tarde" });
    var donCaja = el("div", { class: "galeria-don-figura" });
    escenario.appendChild(donCaja);
    var globo = el("div", { class: "globo cola-izq galeria-globo", text: "¡Toca una pose para verme en acción!" });
    escenario.appendChild(globo);
    c.appendChild(escenario);
    var dp = DDH.DonPeiro.crear(donCaja, { pose: "saludando" });
    var poses = el("div", { class: "galeria-poses" });
    DDH.DonPeiro.poses.forEach(function (p) {
      var b = el("button", { type: "button", class: "pose-mini" }, [
        el("span", { class: "pose-mini-arte", html: DDH.DonPeiro.svg(p) }),
        el("span", { class: "pose-mini-nombre", text: DDH.DonPeiro.nombresPoses[p] })
      ]);
      b.addEventListener("click", function () {
        DDH.sonar("boing");
        dp.pose(p);
        DDH.$$(".pose-mini", poses).forEach(function (x) { x.classList.remove("activa"); });
        b.classList.add("activa");
        globo.textContent = DDH.DonPeiro.nombresPoses[p] + ".";
        dp.hablar(true); setTimeout(function () { dp.hablar(false); }, 900);
      });
      poses.appendChild(b);
    });
    c.appendChild(poses);
    var hablar = DDH.boton("Hacer hablar a Don Peiro", { icono: "sonido", alClic: function () {
      dp.hablar(true);
      globo.textContent = "«Del dicho al hecho hay mucho trecho», decía mi abuelo, y tenía toda la razón.";
      setTimeout(function () { dp.hablar(false); }, 2600);
    } });
    c.appendChild(el("div", { class: "galeria-acciones" }, [hablar]));

    // Elenco
    c.appendChild(el("h2", { text: "El elenco del barrio" }));
    var elenco = el("div", { class: "galeria-elenco" });
    DDH.Personajes.elenco.forEach(function (p) {
      elenco.appendChild(el("figure", { class: "ficha-personaje vineta" }, [
        el("div", { class: "ficha-arte", html: DDH.Personajes.svg(p) }),
        el("figcaption", {}, [el("strong", { text: p.nombre }), el("span", { text: p.rol })])
      ]));
    });
    c.appendChild(elenco);

    // Personajes combinables
    c.appendChild(el("h2", { text: "Personajes combinables (se generan al azar)" }));
    var azar = el("div", { class: "galeria-elenco galeria-azar" });
    function llenarAzar() {
      azar.innerHTML = "";
      var az = new DDH.Azar(DDH.nuevaSemilla());
      for (var i = 0; i < 6; i++) {
        var r = DDH.Personajes.aleatorio(az);
        azar.appendChild(el("figure", { class: "ficha-personaje vineta" }, [
          el("div", { class: "ficha-arte", html: DDH.Personajes.svg(r) }),
          el("figcaption", {}, [el("strong", { text: r.nombre })])
        ]));
      }
    }
    llenarAzar();
    c.appendChild(azar);
    c.appendChild(el("div", { class: "galeria-acciones" }, [DDH.boton("Generar otros personajes", { icono: "estrella", estilo: "azul", alClic: function () { llenarAzar(); } })]));

    // Reversos y mesas
    c.appendChild(el("h2", { text: "Reversos de las tarjetas" }));
    var rev = el("div", { class: "galeria-reversos" });
    DDH.Mesa.reversos.forEach(function (r) {
      rev.appendChild(el("figure", { class: "ficha-reverso" }, [el("div", { class: "ficha-rev-arte", html: r.svg })]));
    });
    c.appendChild(rev);
    c.appendChild(el("h2", { text: "Mesas de juego" }));
    var mesas = el("div", { class: "galeria-mesas" });
    DDH.Mesa.mesas.forEach(function (m) {
      mesas.appendChild(el("figure", { class: "ficha-mesa" }, [el("div", { class: "jp-mesa mesa-" + m.clave }), el("figcaption", { text: m.nombre })]));
    });
    c.appendChild(mesas);

    // Escenarios
    c.appendChild(el("h2", { text: "Escenarios chilenos" }));
    var esc = el("div", { class: "galeria-escenarios" });
    DDH.Escenarios.lista.forEach(function (s, i) {
      esc.appendChild(el("figure", { class: "ficha-escenario vineta" }, [
        el("div", { class: "ficha-esc-arte", html: DDH.Escenarios.svg(s.clave, { hora: DDH.Escenarios.horas[i % 3] }) }),
        el("figcaption", { text: s.nombre })
      ]));
    });
    c.appendChild(esc);

    return { limpiar: function () { dp.destruir(); } };
  });
})();
;

/* ===== js/main.js ===== */
/* =========================================================
   Del dicho al hecho · main.js
   Arranque del juego.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;

  function iniciar() {
    DDH.aplicarTamanoTexto();
    DDH.aplicarFluidez();
    document.documentElement.classList.toggle("con-sonido", !!DDH.prefs.sonido);
    // Desbloquear audio en el primer toque (requisito de los navegadores móviles)
    document.addEventListener("pointerdown", function primer() {
      if (DDH.prefs.sonido) DDH.sonar("clic");
      document.removeEventListener("pointerdown", primer);
    });
    DDH.Banco.cargar().then(function () {
      DDH.ir("portada", {}, { sinAnimacion: true });
    }, function (err) {
      console.error(err);
      var c = document.getElementById("cargando");
      if (c) c.innerHTML = "<p>No se pudo cargar el banco de refranes. Revisa que los archivos <b>banco-*.json</b> estén junto a index.html y vuelve a cargar la página.</p>";
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
;
