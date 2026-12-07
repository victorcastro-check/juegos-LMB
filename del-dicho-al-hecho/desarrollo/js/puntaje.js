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
