/* =========================================================
   Del dicho al hecho · escenas/portada.js
   Portada tipo revista de historietas. Cada vez que se abre
   se imprime una "edición" distinta: número, colores,
   escenario, pose de Don Peiro, personajes, titulares.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var el = DDH.el;

  var PALETAS = [
    { id: "a", banda: "#C2552D", letra: "#F4C430", sombra: "#1F3F66", fondo: "#F4C430", pie: "#1F3F66" },
    { id: "b", banda: "#2F6690", letra: "#F4C430", sombra: "#C8312B", fondo: "#E9C46A", pie: "#C2552D" },
    { id: "c", banda: "#4F8A3C", letra: "#FFF8E6", sombra: "#C2552D", fondo: "#F4C430", pie: "#1E140D" },
    { id: "d", banda: "#F4C430", letra: "#C8312B", sombra: "#1F3F66", fondo: "#C2552D", pie: "#1F3F66" },
    { id: "e", banda: "#D99A2B", letra: "#FFF8E6", sombra: "#C8312B", fondo: "#2F6690", pie: "#C8312B" },
    { id: "f", banda: "#C8312B", letra: "#FFF8E6", sombra: "#D99A2B", fondo: "#7FB3D5", pie: "#1F3F66" }
  ];
  var ESPECIALES = ["¡Edición especial de Fiestas Patrias!", "¡Especial de verano!", "¡Número de colección!", "¡Edición de invierno!", "¡De la feria a la caleta!", "¡Número aniversario!", "¡Edición del barrio!", "¡Especial dichos chilenos!"];
  var DESTACADOS = ["¡3 aventuras completas!", "¡Con los dichos más chilenos!", "¡Gana monedas de oro!", "¡Desafíos de ingenio!", "¡Los enredos del barrio!", "¡Pon a prueba tu ingenio!"];
  var GLOBOS = [
    "¡Camarón que se duerme se lo lleva la corriente!",
    "¡Del dicho al hecho hay mucho trecho!",
    "¡Más vale pájaro en mano que cien volando!",
    "¡Al que madruga, Dios lo ayuda!",
    "¡A caballo regalado no se le miran los dientes!",
    "¡Cuando el río suena, piedras trae!",
    "¡No hay mal que por bien no venga!",
    "¡Perro que ladra no muerde!",
    "¡Dime con quién andas y te diré quién eres!",
    "¡En casa de herrero, cuchillo de palo!"
  ];
  var ONOS = ["¡PAF!", "¡ZAS!", "¡PLOP!", "¡CHAN!", "¡BUM!", "¡TOING!", "¡CRAC!", "¡GLUP!"];
  var POSES = ["saludando", "celebrando", "senalando", "riendose", "sorprendido", "aconsejando", "explicando"];
  var MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

  /* Genera una edición evitando repetir lo de la edición anterior */
  function nuevaEdicion() {
    var previa = DDH.cargar("edicion", null) || {};
    var numero = (previa.numero || 0) + 1;
    var az = new DDH.Azar(DDH.nuevaSemilla());
    var claves = DDH.Escenarios.lista.map(function (e) { return e.clave; });
    var elenco = DDH.Personajes.elenco.map(function (p) { return p.id; });
    var ed = {
      numero: numero,
      semilla: az.entero(1, 1e9),
      paleta: az.unoEvitando(PALETAS.map(function (p) { return p.id; }), [previa.paleta]),
      escenario: az.unoEvitando(claves, [previa.escenario]),
      hora: az.uno(DDH.Escenarios.horas),
      pose: az.unoEvitando(POSES, [previa.pose]),
      elenco: az.mezclar(elenco.filter(function (id) { return (previa.elenco || []).indexOf(id) === -1; })).slice(0, 2),
      especial: az.unoEvitando(ESPECIALES, [previa.especial]),
      destacado: az.unoEvitando(DESTACADOS, [previa.destacado]),
      globo: az.unoEvitando(GLOBOS, [previa.globo]),
      ono: az.unoEvitando(ONOS, [previa.ono]),
      precio: az.uno([200, 250, 300, 350, 400, 500]),
      ladoDon: az.uno(["izq", "der"])
    };
    DDH.guardar("edicion", ed);
    DDH.edicionActual = numero;
    return ed;
  }

  function codigoBarras(az) {
    var s = '<svg viewBox="0 0 90 40" class="rv-barras" aria-hidden="true"><rect width="90" height="40" fill="#FFF"/>';
    var x = 5;
    while (x < 85) { var w = az.uno([1, 1, 2, 3]); s += '<rect x="' + x + '" y="4" width="' + w + '" height="26" fill="#1E140D"/>'; x += w + az.uno([1, 2, 2, 3]); }
    s += '<text x="45" y="38" text-anchor="middle" font-family="Rotulo, Impact" font-size="8" fill="#1E140D">7 80' + az.entero(1000, 9999) + " " + az.entero(10000, 99999) + "</text></svg>";
    return s;
  }

  DDH.registrarEscena("portada", function (pagina) {
    var ed = nuevaEdicion();
    var pal = PALETAS.filter(function (p) { return p.id === ed.paleta; })[0] || PALETAS[0];
    var az = new DDH.Azar(ed.semilla);
    var hoy = new Date();

    pagina.classList.add("mesa");
    var contenido = el("div", { class: "portada-contenido" });
    pagina.appendChild(contenido);

    /* ---------- La revista ---------- */
    var rev = el("article", { class: "revista grano", "aria-label": "Portada de la revista Del dicho al hecho, edición número " + ed.numero });
    rev.style.setProperty("--rv-banda", pal.banda);
    rev.style.setProperty("--rv-fondo", pal.fondo);
    rev.style.setProperty("--rv-pie", pal.pie);

    // Cabecera
    var cab = el("header", { class: "rv-cabecera trama" });
    cab.appendChild(el("div", { class: "rv-numero" }, [
      el("span", { class: "rv-n", text: "N° " + ed.numero }),
      el("span", { class: "rv-precio", text: "$" + ed.precio }),
      el("span", { class: "rv-fecha", text: MESES[hoy.getMonth()] + " " + hoy.getFullYear() })
    ]));
    cab.appendChild(el("h1", { class: "rv-titulo", "data-foco": "", html: DDH.titular(["DEL DICHO", "AL HECHO"], { relleno: pal.letra, sombra: pal.sombra, ancho: 620 }) }));
    cab.appendChild(el("div", { class: "rv-logo" }, [el("img", { src: "assets/logo-lmb.png", alt: "Liceo Manuel Bulnes" })]));
    rev.appendChild(cab);
    rev.appendChild(el("div", { class: "rv-cinta" }, [el("span", { text: "Las aventuras de Don Peiro" })]));

    // Arte de portada
    var arte = el("div", { class: "rv-arte vineta" });
    arte.innerHTML = DDH.Escenarios.svg(ed.escenario, { hora: ed.hora, azar: new DDH.Azar(ed.semilla + 7) });
    var actores = el("div", { class: "rv-actores lado-" + ed.ladoDon });
    var secundarios = ed.elenco.map(function (id, i) {
      var base = DDH.Personajes.buscar(id) || DDH.Personajes.elenco[i];
      var r = DDH.Personajes.variar(base, az, { expresion: az.uno(["feliz", "sorprendido", "picaro", "preocupado"]) });
      var caja = el("div", { class: "rv-secundario rv-sec-" + i, html: DDH.Personajes.svg(r, { voltear: i === 1 }) });
      return caja;
    });
    var donCaja = el("div", { class: "rv-don" });
    actores.appendChild(secundarios[0]);
    actores.appendChild(donCaja);
    actores.appendChild(secundarios[1]);
    arte.appendChild(actores);
    var dp = DDH.DonPeiro.crear(donCaja, { pose: ed.pose });

    var globo = el("div", { class: "globo rv-globo cola-abajo-der", text: ed.globo });
    arte.appendChild(globo);
    var ono = el("div", { class: "rv-ono", html: DDH.onomatopeya(ed.ono, { azar: az }) });
    arte.appendChild(ono);
    var destacado = el("div", { class: "rv-destacado" });
    destacado.innerHTML = '<svg viewBox="0 0 200 200" aria-hidden="true"><g filter="url(#trazo1)"><polygon points="' + DDH.puntas(100, 100, 96, 96, 16, 0.18, az) + '" fill="#C8312B" stroke="#1E140D" stroke-width="5"/></g></svg>';
    destacado.appendChild(el("span", { text: ed.destacado }));
    arte.appendChild(destacado);
    rev.appendChild(arte);

    // Pie de portada
    var pie = el("footer", { class: "rv-pie" });
    pie.appendChild(el("div", { class: "rv-pie-texto" }, [
      el("strong", { text: DDH.config.liceo }),
      el("span", { text: DDH.config.profesor + " · " + DDH.config.asignatura + " · " + DDH.config.nivel })
    ]));
    pie.appendChild(el("img", { class: "rv-slep", src: "assets/logo-slep.png", alt: "SLEP Valle Diguillín" }));
    pie.appendChild(el("div", { html: codigoBarras(az) }));
    rev.appendChild(pie);
    rev.appendChild(el("div", { class: "rv-especial", text: ed.especial }));
    contenido.appendChild(rev);

    /* ---------- Menú ---------- */
    var menu = el("nav", { class: "portada-menu", "aria-label": "Menú principal" });
    var hay = DDH.hayPartidaGuardada();
    var guardada = hay ? DDH.cargar("partida", null) : null;
    menu.appendChild(DDH.boton("Nueva partida", { icono: "flecha", estilo: "amarillo", clase: "boton-grande", giro: -1.5, alClic: function () {
      DDH.ir("registro");
    } }));
    menu.appendChild(DDH.boton("Continuar partida", {
      icono: "libro", estilo: "azul", giro: 1, deshabilitado: !hay,
      sub: guardada ? guardada.jugador.nombres.split(" ")[0] + " · " + (guardada.terminada ? "ver resultados" : guardada.etapasCompletas.length >= 3 ? "revista terminada" : "etapa " + guardada.etapa) : "No hay partidas guardadas",
      alClic: function () {
        var p = DDH.continuarPartida();
        if (!p) return;
        var destino = p.terminada ? "resultados" : p.escena && p.escena !== "portada" ? p.escena : "indice";
        DDH.ir(destino, p.datosEscena || {});
      }
    }));
    var fila = el("div", { class: "portada-fila" });
    fila.appendChild(DDH.boton("Cómo jugar", { icono: "libro", alClic: DDH.comoJugar }));
    fila.appendChild(DDH.botonSonido());
    fila.appendChild(DDH.boton("Créditos", { icono: "estrella", alClic: DDH.creditos }));
    menu.appendChild(fila);
    contenido.appendChild(menu);
    // informes de evaluación que no alcanzaron a enviarse
    if (DDH.Envio) DDH.Envio.avisoPendientes(menu);

    // Interacción: tocar a Don Peiro lo hace reaccionar
    var reacciones = ["riendose", "sorprendido", "celebrando", "pensando", "aconsejando", "saludando"];
    donCaja.setAttribute("role", "button");
    donCaja.setAttribute("tabindex", "0");
    donCaja.setAttribute("aria-label", "Saludar a Don Peiro");
    function reaccionar() {
      var p = DDH.azar.unoEvitando(reacciones, [dp.poseActual()]);
      dp.pose(p);
      DDH.sonar(p === "riendose" ? "risa" : p === "sorprendido" ? "sorpresa" : "boing");
      DDH.lanzarOnomatopeya(arte, DDH.azar.uno(ONOS), { x: 50, y: 30 });
    }
    donCaja.addEventListener("click", reaccionar);
    donCaja.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); reaccionar(); } });

    // Los ojos de Don Peiro siguen el puntero
    function mirar(ev) {
      var r = donCaja.getBoundingClientRect();
      var x = ((ev.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2));
      var y = ((ev.clientY - (r.top + r.height * 0.3)) / (window.innerHeight / 2));
      dp.mirar(x * 1.6, y * 1.6);
    }
    window.addEventListener("pointermove", mirar);

    return {
      alMostrar: function () { ono.classList.add("aparece"); },
      limpiar: function () { window.removeEventListener("pointermove", mirar); dp.destruir(); }
    };
  });
})();
