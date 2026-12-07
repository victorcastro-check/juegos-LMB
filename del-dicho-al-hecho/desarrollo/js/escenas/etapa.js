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
