/* =========================================================
   Del dicho al hecho · escenas/registro.js
   "Cupón de suscripción": nombres, apellidos y curso.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var el = DDH.el;

  function capitalizar(t) {
    return t.trim().replace(/\s+/g, " ").toLowerCase().replace(/(^|[\s-])([a-záéíóúñü])/g, function (m, a, b) { return a + b.toUpperCase(); });
  }
  var VALIDO = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]{2,40}$/;

  DDH.registrarEscena("registro", function (pagina) {
    var previo = DDH.memoriaJugador || (DDH.cargar("partida", null) || {}).jugador || DDH.cargar("ultimoJugador", null) || {};
    var previoModo = DDH.cargar("ultimoModo", null) || {};
    pagina.classList.add("con-escenario");

    var cont = el("div", { class: "registro" });
    pagina.appendChild(cont);

    // Viñeta superior con Don Peiro
    var vin = el("div", { class: "vineta registro-vineta" });
    vin.innerHTML = DDH.Escenarios.svg("liceo", { hora: DDH.azar.uno(["manana", "tarde"]) });
    cont.appendChild(vin);
    var cartucho = el("div", { class: "cartucho registro-cartucho", text: "Mientras tanto, a la entrada del liceo…" });
    vin.appendChild(cartucho);
    var donCaja = el("div", { class: "registro-don" });
    vin.appendChild(donCaja);
    var dp = DDH.DonPeiro.crear(donCaja, { pose: "saludando" });
    var globo = el("div", { class: "globo cola-izq registro-globo", role: "status", "aria-live": "polite" });
    vin.appendChild(globo);

    function decir(t, pose) {
      globo.textContent = t;
      globo.classList.remove("pop"); void globo.offsetWidth; globo.classList.add("pop");
      if (pose) dp.pose(pose);
      dp.hablar(true);
      setTimeout(function () { dp.hablar(false); }, Math.min(2600, 40 * t.length));
    }
    decir("¡Buenas, buenas! Soy Don Peiro. Antes de abrir la revista, llena tu cupón de lector.", "saludando");

    // Cupón
    var form = el("form", { class: "cupon", novalidate: true, autocomplete: "on" });
    form.appendChild(el("div", { class: "cupon-tijera", "aria-hidden": "true", html: DDH.icono("descarte") }));
    form.appendChild(el("h2", { class: "cupon-titulo", "data-foco": "", text: "Cupón del lector" }));
    form.appendChild(el("p", { class: "cupon-bajada", text: "Recórtalo, llénalo y entra a la aventura." }));

    function campo(id, etiqueta, valor, tipo) {
      var c = el("div", { class: "campo" });
      c.appendChild(el("label", { for: id, text: etiqueta }));
      var inp;
      if (tipo === "select") {
        inp = el("select", { id: id, name: id, required: true });
        inp.appendChild(el("option", { value: "", text: "Elige tu curso…" }));
        DDH.config.cursos.forEach(function (c2) { inp.appendChild(el("option", { value: c2, text: c2, selected: valor === c2 ? true : null })); });
      } else {
        inp = el("input", { id: id, name: id, type: "text", required: true, maxlength: "40", value: valor || "", autocomplete: id === "nombres" ? "given-name" : "family-name", spellcheck: "false", autocapitalize: "words" });
      }
      c.appendChild(inp);
      c.appendChild(el("span", { class: "campo-error", "aria-live": "polite" }));
      form.appendChild(c);
      return inp;
    }
    // ¿Evaluación o práctica?
    var servidor = DDH.Envio && DDH.Envio.configurado();
    var CFG = window.DDH_CONFIG || {};
    var modoCaja = el("fieldset", { class: "campo cupon-modo" });
    modoCaja.appendChild(el("legend", { text: "¿Cómo vas a jugar?" }));
    function opcionModo(valor, titulo, detalle, deshabilitada) {
      var id = "modo-" + valor;
      var inp = el("input", { type: "radio", name: "modo", id: id, value: valor, disabled: deshabilitada ? true : null });
      var lab = el("label", { for: id, class: "modo-op" + (deshabilitada ? " deshabilitada" : "") }, [inp, el("span", { class: "modo-txt" }, [el("b", { text: titulo }), el("small", { text: detalle })])]);
      modoCaja.appendChild(lab);
      return inp;
    }
    var rEval = opcionModo("evaluada", "Evaluación", servidor ? "Con el código que te da tu profesor. Al terminar se envía tu informe." : "El profesor aún no activa el envío de informes en este juego.", !servidor);
    var rPrac = CFG.permitirPractica === false ? null : opcionModo("practica", "Práctica", "Para entrenar: no genera informe ni nota oficial.", false);
    var codigoCaja = el("div", { class: "campo cupon-codigo" });
    codigoCaja.appendChild(el("label", { for: "codigo", text: "Código de sesión (te lo da tu profesor)" }));
    var codigo = el("input", { id: "codigo", name: "codigo", type: "text", maxlength: "20", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", value: previoModo.codigo || "", inputmode: "text" });
    codigoCaja.appendChild(codigo);
    codigoCaja.appendChild(el("span", { class: "campo-error", "aria-live": "polite" }));
    modoCaja.appendChild(codigoCaja);
    var errModo = el("span", { class: "campo-error modo-error", "aria-live": "polite" });
    modoCaja.appendChild(errModo);
    function elegido() { return rEval.checked ? "evaluada" : rPrac && rPrac.checked ? "practica" : ""; }
    function verModo() { codigoCaja.hidden = elegido() !== "evaluada"; }
    if (servidor && previoModo.modo !== "practica") rEval.checked = true; else if (rPrac) rPrac.checked = true;
    [rEval, rPrac].forEach(function (r) { if (r) r.addEventListener("change", function () { verModo(); errModo.textContent = ""; decir(elegido() === "evaluada" ? "¡Evaluación! Escribe el código de tu profesor. Tranquilo: puedes usar pistas y equivocarte una vez." : "¡Práctica! Aquí se entrena sin presión: no hay informe para el profesor.", "explicando"); }); });
    codigo.addEventListener("input", function () { codigo.value = codigo.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""); marcar(codigo, ""); });
    verModo();

    var nombres = campo("nombres", "Nombres", previo.nombres);
    var apellidos = campo("apellidos", "Apellidos", previo.apellidos);
    var curso = campo("curso", "Curso", previo.curso, "select");
    form.appendChild(modoCaja);

    var acciones = el("div", { class: "cupon-acciones" });
    var listo = DDH.boton("¡Listo, a la aventura!", { icono: "flecha", estilo: "amarillo", clase: "boton-grande" });
    listo.type = "submit";
    acciones.appendChild(listo);
    acciones.appendChild(DDH.boton("Volver a la portada", { alClic: function () { DDH.ir("portada", {}, { direccion: "atras" }); } }));
    form.appendChild(acciones);
    cont.appendChild(form);

    function marcar(inp, msg) {
      var err = inp.parentNode.querySelector(".campo-error");
      err.textContent = msg || "";
      inp.classList.toggle("invalido", !!msg);
      inp.setAttribute("aria-invalid", msg ? "true" : "false");
      if (msg) { inp.classList.remove("sacude"); void inp.offsetWidth; inp.classList.add("sacude"); }
    }
    [nombres, apellidos].forEach(function (i) {
      i.addEventListener("input", function () { marcar(i, ""); });
      i.addEventListener("focus", function () { dp.pose("explicando"); dp.mirar(0.2, 0.9); });
    });
    curso.addEventListener("change", function () { marcar(curso, ""); if (curso.value) decir("¡" + curso.value + "! Buen curso, sí señor.", "celebrando"); });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var n = capitalizar(nombres.value), a = capitalizar(apellidos.value), c = curso.value;
      var ok = true;
      if (!VALIDO.test(n)) { marcar(nombres, n ? "Usa solo letras (2 a 40)." : "Escribe tus nombres."); ok = false; }
      if (!VALIDO.test(a)) { marcar(apellidos, a ? "Usa solo letras (2 a 40)." : "Escribe tus apellidos."); ok = false; }
      if (!c) { marcar(curso, "Elige tu curso."); ok = false; }
      var modo = elegido();
      if (!modo) { errModo.textContent = "Elige evaluación o práctica."; ok = false; }
      var cod = codigo.value.trim();
      if (modo === "evaluada" && !/^[A-Z0-9-]{3,20}$/.test(cod)) { marcar(codigo, "Escribe el código de tu profesor."); ok = false; }
      if (!ok) {
        DDH.sonar("error");
        decir("¡Pucha! Al cupón le falta algo. «El que no llora, no mama»: revisa lo marcado en rojo.", "preocupado");
        var primero = form.querySelector(".invalido"); if (primero) primero.focus();
        return;
      }
      nombres.value = n; apellidos.value = a;
      var jugador = { nombres: n, apellidos: a, curso: c };
      if (modo === "evaluada") {
        listo.disabled = true;
        decir("Un momentito: estoy revisando el código con el liceo…", "pensando");
        DDH.Envio.validarSesion(cod, c).then(function (r) {
          listo.disabled = false;
          if (!r || !r.ok) { marcar(codigo, (r && r.error) || "No pude revisar el código."); decir("Mmm, el liceo no me reconoce ese código. Pregúntale a tu profesor.", "preocupado"); DDH.sonar("error"); return; }
          if (!r.valida) { marcar(codigo, r.mensaje || "Ese código no está activo."); decir(r.mensaje || "Ese código no está activo ahora. Pregúntale a tu profesor.", "preocupado"); DDH.sonar("error"); return; }
          comenzar(jugador, { modo: "evaluada", sesion: { codigo: cod, curso: r.curso || "", verificada: true } });
        }, function () {
          listo.disabled = false;
          decir("No pude comprobar el código ahora (¿sin internet?). Puedes jugar igual: se comprobará al enviar tu informe.", "preocupado");
          comenzar(jugador, { modo: "evaluada", sesion: { codigo: cod, curso: "", verificada: false } }, 3200);
        });
        return;
      }
      comenzar(jugador, { modo: "practica" });
    });
    function comenzar(jugador, op, demora) {
      DDH.guardar("ultimoJugador", jugador);
      DDH.guardar("ultimoModo", { modo: op.modo, codigo: op.sesion ? op.sesion.codigo : "" });
      DDH.nuevaPartida(jugador, op);
      DDH.sonar("exito");
      var hs = DDH.humor("saludo");
      decir(hs.texto + " Abramos la revista…", hs.pose || "celebrando");
      DDH.confeti(pagina, 30);
      setTimeout(function () { DDH.ir("indice"); }, demora || 2200);
    }

    return { limpiar: function () { dp.destruir(); } };
  });
})();
