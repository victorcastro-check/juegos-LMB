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
