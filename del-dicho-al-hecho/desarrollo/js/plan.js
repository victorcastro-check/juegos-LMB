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
