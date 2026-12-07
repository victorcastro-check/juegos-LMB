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
    version: "1.0.0 · Fase 6",
    liceo: "Liceo Manuel Bulnes",
    profesor: "Prof. Víctor Castro",
    asignatura: "Lengua y Literatura",
    nivel: "1° Medio",
    cursos: ["1° Medio A", "1° Medio B", "1° Medio C", "1° Medio D", "1° Medio E", "1° Medio F"],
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
