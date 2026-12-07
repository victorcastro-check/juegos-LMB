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
