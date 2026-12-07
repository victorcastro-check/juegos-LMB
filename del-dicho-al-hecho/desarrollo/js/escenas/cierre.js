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
