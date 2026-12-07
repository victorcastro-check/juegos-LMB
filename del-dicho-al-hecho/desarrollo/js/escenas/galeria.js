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
