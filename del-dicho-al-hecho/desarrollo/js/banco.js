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
