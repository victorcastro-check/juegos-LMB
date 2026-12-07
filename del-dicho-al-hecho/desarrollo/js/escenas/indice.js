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
      el("p", { class: "indice-modo modo-" + (e.modo || "practica"), text: e.modo === "evaluada" ? "Modo evaluación · código " + ((e.sesion && e.sesion.codigo) || "") : "Modo práctica · sin informe" })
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
