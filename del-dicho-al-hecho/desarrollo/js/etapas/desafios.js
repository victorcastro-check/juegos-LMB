/* =========================================================
   Del dicho al hecho · etapas/desafios.js
   ETAPA 3 · LOS DESAFÍOS DE DON PEIRO
   ---------------------------------------------------------
   14 desafíos por partida (rondas de 5, 5 y 4), intercalados:
     A · Completar (4): fragmento, arrastrar palabras,
         ordenar segmentos, opciones en el espacio.
     B · Corregir (4): tocar el fragmento errado y reemplazarlo.
         Las variantes legítimas no se penalizan.
     C · Aplicar (6): aconsejar con un refrán; la historieta
         continúa con consecuencias según la elección.
   Dos intentos confirmados por desafío. Registro por modalidad.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var el = DDH.el;
  var INTENTOS = 2;
  var MECANICAS = ["fragmento", "arrastrar", "ordenar", "opciones"];
  var NOMBRE_TIPO = { A: "Completar", B: "Corregir", C: "Aplicar" };
  var NOMBRE_MEC = { fragmento: "Elige el final", arrastrar: "Arrastra las palabras", ordenar: "Ordena el refrán", opciones: "Completa el espacio" };

  function porId(lista, id) { for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i]; return null; }
  function item(p) { return DDH.Banco.desafio(p.tipo, p.id); }

  /* ---------- Plan de la etapa: 14 desafíos en 3 rondas ---------- */
  function plan(e) {
    if (e.juego3 && e.juego3.plan) return e.juego3.plan;
    if (e.plan) {
      // Fase 5: los 14 desafíos y sus mecánicas vienen del plan de la partida
      e.juego3 = { plan: e.plan.desafios.map(function (r) { return r.map(function (x) { return { tipo: x.tipo, id: x.id, mec: x.mec }; }); }), ronda: 0, actual: 0, estado: {}, orden: {} };
      return e.juego3.plan;
    }
    var az = new DDH.Azar(e.semilla + 3333);
    // C: 2 por ronda; A y B: 4 cada uno, con al menos uno por ronda
    var ab = az.mezclar([[2, 1], [1, 2], [1, 1]]);
    // la ronda 3 tiene 4 desafíos: le corresponde la combinación [1,1]
    var r12 = ab.filter(function (x) { return !(x[0] === 1 && x[1] === 1); });
    var mezcla = [r12[0], r12[1], [1, 1]];
    var previa = DDH.cargar("hist_desafios_prev", []);
    var usadosRef = {};
    var tipos = [];
    var planR = [1, 2, 3].map(function (r) {
      var lista = [];
      var n = { A: mezcla[r - 1][0], B: mezcla[r - 1][1], C: 2 };
      ["C", "A", "B"].forEach(function (t) {
        var pool = { A: DDH.DESAFIOS.completar, B: DDH.DESAFIOS.corregir, C: DDH.DESAFIOS.aplicar }[t].filter(function (x) { return x.nivel === r; });
        var orden = az.mezclar(pool.filter(function (x) { return previa.indexOf(x.id) === -1; })).concat(az.mezclar(pool.filter(function (x) { return previa.indexOf(x.id) !== -1; })));
        var k = 0;
        orden.forEach(function (x) {
          if (k >= n[t] || usadosRef[x.ref]) return;
          usadosRef[x.ref] = true; k++;
          lista.push({ tipo: t, id: x.id });
        });
        orden.forEach(function (x) { if (k < n[t] && !lista.some(function (l) { return l.id === x.id; })) { lista.push({ tipo: t, id: x.id }); k++; } });
      });
      return az.mezclar(lista);
    });
    // mecánicas distintas para los 4 de completar, en orden de aparición
    var mecs = az.mezclar(MECANICAS), mi = 0;
    planR.forEach(function (lista) { lista.forEach(function (p) { if (p.tipo === "A") p.mec = mecs[mi++ % 4]; }); });
    var ids = [];
    planR.forEach(function (l) { l.forEach(function (p) { ids.push(p.id); }); });
    DDH.guardar("hist_desafios_actual", ids);
    e.juego3 = { plan: planR, ronda: 0, actual: 0, estado: {}, orden: {} };
    return planR;
  }

  /* ---------- Registro ---------- */
  function registro(e) {
    e.registro = e.registro || {};
    if (!e.registro.etapa3) {
      e.registro.etapa3 = { inicio: new Date().toISOString(), fin: null, tiempoMs: 0, rondas: {}, desafios: {}, errores: 0, ayudas: { pista: 0, descarte: 0, herradura: 0 }, reintentos: 0, variantesConsultadas: 0 };
    }
    return e.registro.etapa3;
  }
  DDH.resumenDesafios = function (e) {
    var R = (e.registro || {}).etapa3;
    if (!R) return null;
    var l = Object.keys(R.desafios).map(function (k) { return R.desafios[k]; }).filter(function (d) { return d.resuelto; });
    function modo(t) {
      var x = l.filter(function (d) { return d.tipo === t; });
      return { total: x.length, primerIntento: x.filter(function (d) { return d.acierto === 1; }).length, segundoIntento: x.filter(function (d) { return d.acierto === 2; }).length,
               fallados: x.filter(function (d) { return d.acierto === 0; }).length, errores: x.reduce(function (s, d) { return s + d.errores; }, 0) };
    }
    return {
      total: l.length,
      primerIntento: l.filter(function (d) { return d.acierto === 1; }).length,
      segundoIntento: l.filter(function (d) { return d.acierto === 2; }).length,
      fallados: l.filter(function (d) { return d.acierto === 0; }).length,
      errores: R.errores, ayudas: R.ayudas, totalAyudas: R.ayudas.pista + R.ayudas.descarte + R.ayudas.herradura, tiempoMs: R.tiempoMs,
      porModalidad: { A: modo("A"), B: modo("B"), C: modo("C") },
      porRonda: [1, 2, 3].map(function (r) {
        var x = l.filter(function (d) { return d.ronda === r; });
        return { ronda: r, total: x.length, aciertos: x.filter(function (d) { return d.acierto > 0; }).length, primerIntento: x.filter(function (d) { return d.acierto === 1; }).length,
                 errores: x.reduce(function (s, d) { return s + d.errores; }, 0), tiempoMs: (R.rondas[r] || {}).tiempoMs || 0 };
      })
    };
  };

  var F = {
    bien1: ["¡Exacto! Ese refrán te lo sabes al revés y al derecho.", "¡Al pelo! Así se dice.", "¡Bacán! Ni yo lo habría dicho mejor.", "¡Eso! Directo al refranero."],
    bien2: ["¡Ahí está! Al segundo intento, pero salió.", "¡Bien corregido! «El que la sigue, la consigue»."],
    mal1: ["Mmm, no es tanto así. Mira de nuevo: te queda un intento.", "¡Casi! Revisa con calma y prueba otra vez.", "No pasa nada, hasta yo me trabo con los dichos. ¡Otro intento!"],
    mal2: ["Esta vez no salió. Mira cómo es el refrán y qué significa.", "No resultó, pero ahora lo vas a recordar para siempre."],
    malC: ["Uy, ese consejo no resultó. ¿Qué otro refrán le darías?", "Mmm, mira cómo terminó… ¡Prueba con otro consejo!"]
  };

  /* =======================================================
     MONTAJE
     ======================================================= */
  function montar(contenedor, ctx) {
    var e = ctx.estado, ronda = ctx.ronda, hud = ctx.hud, dlg = ctx.dialogo;
    var R = registro(e);
    R.rondas[ronda] = R.rondas[ronda] || { inicio: new Date().toISOString(), tiempoMs: 0 };
    var P = plan(e);
    var J = e.juego3;
    if (J.ronda !== ronda) { J.ronda = ronda; J.actual = 0; }
    var lista = P[ronda - 1];
    DDH.guardarPartida();

    var raiz = el("section", { class: "juego-desafios", "aria-label": "Los desafíos de Don Peiro" });
    contenedor.appendChild(raiz);
    var vivo = true, timers = [], tReloj = 0, dons = [], fase = "", it = null, pl = null, est = null, reg = null, sinVidas = false;
    var zona, accion;

    function later(fn, ms) { var t = setTimeout(function () { if (vivo) fn(); }, ms); timers.push(t); return t; }
    function decir(l, pose) { dlg.decir(Array.isArray(l) ? DDH.azar.uno(l) : l, { pose: pose }); }
    function azItem(sal) { return new DDH.Azar(DDH.Historieta.hash(pl.id + (sal || "")) + e.semilla + (R.reintentos || 0)); }

    function tic() {
      if (!vivo) return;
      var modal = DDH.$("#capa-modal");
      if (document.visibilityState === "visible" && (!modal || modal.hidden)) {
        R.tiempoMs += 1000; R.rondas[ronda].tiempoMs += 1000;
        if (reg) reg.tiempoMs += 1000;
        if (R.tiempoMs % 5000 === 0) DDH.guardarPartida();
      }
      tReloj = setTimeout(tic, 1000);
    }
    var ro = null;
    function medirDialogo() { if (dlg.elemento) ctx.pagina.style.setProperty("--alto-dialogo", (dlg.elemento.offsetHeight - 6) + "px"); }
    if (window.ResizeObserver) { ro = new ResizeObserver(medirDialogo); ro.observe(dlg.elemento); }
    medirDialogo();

    /* ---------- Utilidades de interfaz ---------- */
    function fichas() {
      var f = el("span", { class: "jp-intentos", "aria-label": "Intentos disponibles: " + (INTENTOS - est.intentos) });
      for (var k = 0; k < INTENTOS; k++) f.appendChild(el("i", { class: k < INTENTOS - est.intentos ? "disp" : "usado" }));
      return el("span", { class: "en-intentos-txt" }, ["Intentos: ", f]);
    }
    function barraConfirmar(texto, alClic) {
      accion = el("div", { class: "en-acciones ds-accion" });
      var b = DDH.boton(texto || "Confirmar", { icono: "estrella", estilo: "amarillo", clase: "ds-confirmar", deshabilitado: true, alClic: alClic });
      accion.appendChild(fichas()); accion.appendChild(b);
      accion.boton = b;
      return accion;
    }
    function habilitar(si) { if (accion && accion.boton) { accion.boton.disabled = !si; accion.boton.classList.toggle("llama", !!si); } }
    function verAbajo(n) { later(function () { try { n.scrollIntoView({ behavior: DDH.movimientoReducido() ? "auto" : "smooth", block: "nearest" }); } catch (x) {} }, 120); }

    function vinetaPersonaje(esc, rolId, expresion, brazos, texto, cart, extra) {
      var base = DDH.Historieta.reparto({ A: rolId }, DDH.Historieta.hash(pl.id) + e.semilla, J.orden[pl.id + "h"] || "manana");
      var v = { esc: esc, cart: cart || "", actores: [{ rol: "A", e: expresion, b: brazos, x: "izq", an: extra || "" }], globos: texto ? [{ rol: "A", t: texto }] : [], objetos: [], ono: "" };
      var caja = DDH.Historieta.dibujar(v, { id: pl.id }, base, azItem("v"), 1);
      caja.classList.add("ds-vineta");
      return caja;
    }

    /* ---------- Paso de un desafío al siguiente ---------- */
    function mostrar() {
      dons.forEach(function (d) { d.destruir(); }); dons = [];
      raiz.innerHTML = "";
      sinVidas = false;
      pl = lista[J.actual];
      it = item(pl);
      est = J.estado[pl.id] || (J.estado[pl.id] = { intentos: 0, resuelto: false, malas: [], descartes: [], fijos: [] });
      if (!J.orden[pl.id + "h"]) J.orden[pl.id + "h"] = azItem("h").uno(["manana", "tarde", "atardecer"]);
      if (!R.desafios[pl.id]) {
        R.desafios[pl.id] = { id: pl.id, tipo: pl.tipo, mecanica: pl.mec || null, ronda: ronda, refran: it.ref, intentos: 0, errores: 0, acierto: null, resuelto: false, asistido: false, respuestas: [], ayudas: 0, tiempoMs: 0 };
      }
      reg = R.desafios[pl.id];
      var cab = el("div", { class: "en-cabecera" }, [
        el("span", { class: "cartucho", text: "Ronda " + ronda + " · Desafío " + (J.actual + 1) + " de " + lista.length }),
        el("span", { class: "ds-tipo ds-tipo-" + pl.tipo, text: NOMBRE_TIPO[pl.tipo] + (pl.mec ? " · " + NOMBRE_MEC[pl.mec] : "") })
      ]);
      raiz.appendChild(cab);
      zona = el("div", { class: "ds-zona" });
      raiz.appendChild(zona);
      raiz.classList.remove("pasa"); void raiz.offsetWidth; raiz.classList.add("pasa");
      fase = "juego";
      if (pl.tipo === "A") montarA();
      else if (pl.tipo === "B") montarB();
      else montarC();
      if (est.resuelto) { fase = "resuelto"; cerrar(true); return; }
      if (pl.tipo !== "C") {
        var intro = {
          fragmento: "Toca el final que le corresponde al refrán y confirma.",
          arrastrar: "Arrastra cada palabra a su espacio… o tócala, que también vale.",
          ordenar: "Pon los trozos en orden: arrástralos o tócalos uno por uno, del primero al último.",
          opciones: "Abre el espacio y elige la palabra que falta.",
          B: "¡Ojo! Este refrán viene chueco. Toca la parte equivocada y después elige cómo se dice bien."
        }[pl.tipo === "B" ? "B" : pl.mec];
        dlg.decir(intro, { pose: pl.tipo === "B" ? "sorprendido" : "senalando" });
      } else dlg.decir("Lee la historieta. Al final tendrás que darle un consejo al personaje.", { pose: "explicando" });
    }

    /* ---------- Resultado de un intento (común) ---------- */
    function registrarIntento(ok, respuesta) {
      est.intentos++; reg.intentos++;
      reg.respuestas.push(respuesta);
      if (ok) {
        est.resuelto = true; reg.resuelto = true; reg.acierto = est.intentos;
        DDH.sonar("sello"); later(function () { DDH.sonar("exito"); }, 200);
        hud.sumarMonedas(pl.tipo === "C" ? (est.intentos === 1 ? 15 : 8) : (est.intentos === 1 ? 12 : 6));
        DDH.lanzarOnomatopeya(ctx.pagina, DDH.azar.uno(["¡BACÁN!", "¡ESO!", "¡AL PELO!", "¡SEÑOR!"]), { x: 50, y: 40, combo: { fondo: "#8DBF5A", letra: "#FFF8E6" } });
        decir(est.intentos === 1 ? F.bien1 : F.bien2, "celebrando");
        DDH.Recompensas.alResolver(est.intentos, false);
        return "bien";
      }
      reg.errores++; R.errores++;
      DDH.sonar("sello_mal");
      if (est.intentos < INTENTOS) { decir(pl.tipo === "C" ? F.malC : F.mal1, "pensando"); DDH.guardarPartida(); return "otra"; }
      est.resuelto = true; reg.resuelto = true; reg.acierto = 0;
      var quedan = e.vidas;
      if (e.protegido) {
        e.protegido = false; e.herraduraSalvo = (e.herraduraSalvo || 0) + 1;
        DDH.lanzarOnomatopeya(ctx.pagina, "¡UF!", { x: 50, y: 40, combo: { fondo: "#7FB3D5", letra: "#FFF8E6" } });
        dlg.decir("La herradura salvó tu copihue. Mira la respuesta correcta.", { pose: "sorprendido" });
      } else {
        quedan = hud.perderVida();
        DDH.lanzarOnomatopeya(ctx.pagina, "¡PLOP!", { x: 50, y: 40, combo: { fondo: "#FFF8E6", letra: "#C8312B" } });
        decir(F.mal2, "preocupado");
      }
      sinVidas = quedan <= 0;
      DDH.Recompensas.alResolver(0, false);
      return "fin";
    }
    function progreso() {
      e.progreso = lista.filter(function (p) { return J.estado[p.id] && J.estado[p.id].resuelto; }).length;
      hud.fijarProgreso(e.progreso);
      DDH.guardarPartida();
    }

    /* ---------- Cierre de cada desafío: Don Peiro explica ---------- */
    function cerrar(restaurando, textoDon) {
      progreso();
      if (accion) { accion.remove(); accion = null; }
      var ref = DDH.refranPorId(it.ref);
      var caja = el("div", { class: "ds-cierre" + (restaurando ? "" : " aparece") });
      var don = el("div", { class: "ds-cierre-don" });
      caja.appendChild(don);
      var sig = ref.significado.charAt(0).toLowerCase() + ref.significado.slice(1);
      var intro = azItem("x").uno(["Este refrán nos enseña que ", "Cuando alguien lo dice, quiere decir que ", "La moraleja es que ", "Lo usamos para recordar que "]);
      var texto = textoDon || (pl.tipo === "C" ? it.expl : (pl.tipo === "B" && it.nota ? it.nota + " " : "") + intro + sig.replace(/\.$/, "") + ".");
      caja.appendChild(el("div", { class: "globo cola-izq ds-cierre-globo", text: texto }));
      zona.appendChild(caja);
      zona.appendChild(el("div", { class: "en-refran ds-refran" + (restaurando ? "" : " aparece") }, [el("strong", { text: "«" + ref.texto + "»" }), pl.tipo === "C" ? el("span", { text: "Significa: " + ref.significado }) : null]));
      var dp = DDH.DonPeiro.crear(don, { pose: reg.acierto ? "aconsejando" : "explicando", hervor: false });
      dons.push(dp);
      dp.hablar(true); later(function () { dp.hablar(false); }, 2400);
      if (sinVidas) { later(ctx.alSinVidas, 2600); return; }
      ponerSiguiente(restaurando);
    }
    function ponerSiguiente(restaurando) {
      var ultima = J.actual >= lista.length - 1;
      var sig = DDH.boton(ultima ? "Terminar la ronda" : "Siguiente desafío", { icono: "flecha", estilo: "amarillo", clase: "boton-grande ds-siguiente", alClic: siguiente });
      var fila = el("div", { class: "en-acciones" }, [sig]);
      zona.appendChild(fila);
      if (!restaurando) verAbajo(fila);
    }
    function siguiente() {
      if (!est.resuelto || sinVidas) return;
      if (J.actual < lista.length - 1) {
        J.actual++; DDH.guardarPartida(); DDH.sonar("pagina");
        mostrar();
        try { ctx.pagina.scrollTo({ top: 0, behavior: "smooth" }); } catch (x) { ctx.pagina.scrollTop = 0; }
      } else {
        R.rondas[ronda].fin = new Date().toISOString();
        DDH.guardarPartida();
        ctx.alCompletarRonda();
      }
    }

    /* =======================================================
       MODALIDAD A · COMPLETAR
       ======================================================= */
    var A = {};
    function montarA() {
      var ref = DDH.refranPorId(it.ref);
      var frases = {
        fragmento: "«" + it.inicio + "…» ¿Cómo era que terminaba?",
        arrastrar: "¡Se me borraron unas palabras del refrán! ¿Me ayudas?",
        ordenar: "¡Se me desordenó el refrán! Ponlo en orden, porfa.",
        opciones: "Me falta una palabra… ¿cuál era?"
      };
      var dos = el("div", { class: "ds-dos" }); zona.appendChild(dos);
      dos.appendChild(vinetaPersonaje(azItem("e").uno(["plaza", "cocina", "feria", "sala", "almacen", "campo"]), it.quien, est.resuelto ? "feliz" : "preocupado", "explica", frases[pl.mec], NOMBRE_MEC[pl.mec]));
      var cont = el("div", { class: "ds-panel" });
      dos.appendChild(cont);
      A = { cont: cont, ref: ref };
      if (pl.mec === "fragmento") aFragmento();
      else if (pl.mec === "opciones") aOpciones();
      else aArrastre(pl.mec);
    }

    // A1 · Elegir el fragmento final
    function aFragmento() {
      var cont = A.cont;
      cont.appendChild(el("p", { class: "ds-refran-linea" }, [el("span", { text: it.inicio + " " }), el("span", { class: "ds-hueco-largo", text: est.resuelto ? it.final : "…" })]));
      var ops = J.orden[pl.id] || (J.orden[pl.id] = azItem("o").mezclar([it.final].concat(it.finales)));
      var cajas = el("div", { class: "ds-opciones" });
      var elegida = null;
      ops.forEach(function (t, i) {
        var b = el("button", { type: "button", class: "ds-tarjeta", "data-letra": "ABCD"[i], text: t });
        if (est.malas.indexOf(t) !== -1) { b.classList.add("incorrecta"); b.disabled = true; }
        if (est.descartes.indexOf(t) !== -1) { b.classList.add("eliminada"); b.disabled = true; }
        if (est.resuelto) { b.disabled = true; if (t === it.final) b.classList.add("correcta"); }
        b.addEventListener("click", function () {
          if (fase !== "juego" || b.disabled) return;
          elegida = t; DDH.sonar("carta");
          DDH.$$(".ds-tarjeta", cajas).forEach(function (x) { x.classList.toggle("elegida", x === b); });
          cont.querySelector(".ds-hueco-largo").textContent = t;
          cont.querySelector(".ds-hueco-largo").classList.add("lleno");
          habilitar(true);
        });
        cajas.appendChild(b);
      });
      cont.appendChild(cajas);
      A.descartar = function () {
        var c = DDH.$$(".ds-tarjeta", cajas).filter(function (x) { return !x.disabled && x.textContent !== it.final; });
        if (c.length <= 1) return false;
        var x = DDH.azar.uno(c); est.descartes.push(x.textContent); x.classList.add("eliminada"); x.disabled = true; x.classList.remove("elegida");
        if (elegida === x.textContent) { elegida = null; habilitar(false); }
        return true;
      };
      if (est.resuelto) return;
      cont.appendChild(barraConfirmar("Confirmar", function () {
        if (!elegida) return;
        var ok = elegida === it.final;
        var r = registrarIntento(ok, elegida);
        var b = DDH.$$(".ds-tarjeta", cajas).filter(function (x) { return x.textContent === elegida; })[0];
        if (r === "bien") { b.classList.remove("elegida"); b.classList.add("correcta"); animarRefran(cont); DDH.$$(".ds-tarjeta", cajas).forEach(function (x) { x.disabled = true; }); fase = "resuelto"; later(function () { cerrar(false); }, 900); return; }
        est.malas.push(elegida); b.classList.remove("elegida"); b.classList.add("incorrecta"); b.disabled = true;
        cont.querySelector(".ds-hueco-largo").textContent = "…"; cont.querySelector(".ds-hueco-largo").classList.remove("lleno");
        elegida = null; habilitar(false); actualizarFichas();
        if (r === "fin") revelarA(cont, cajas);
      }));
    }

    // A4 · Opciones en el espacio
    function aOpciones() {
      var cont = A.cont;
      var palabra = it.huecos[0];
      var partes = A.ref.texto.split(new RegExp("(^|[\\s,¿¡«])(" + palabra + ")(?=[\\s,.!?»]|$)"));
      // partes: [antes, sep, palabra, después]
      var linea = el("p", { class: "ds-refran-linea" });
      linea.appendChild(document.createTextNode(partes[0] + (partes[1] || "")));
      var hueco = el("button", { type: "button", class: "ds-desplegable", "aria-haspopup": "listbox", "aria-expanded": "false", text: est.resuelto ? palabra : "▾ elige" });
      linea.appendChild(hueco);
      linea.appendChild(document.createTextNode(partes.slice(3).join("")));
      cont.appendChild(linea);
      var ops = J.orden[pl.id] || (J.orden[pl.id] = azItem("o").mezclar([palabra, it.palabras[0], it.palabras[1]]));
      var menu = el("div", { class: "ds-menu", role: "listbox", hidden: true });
      var elegida = null;
      ops.forEach(function (t) {
        var b = el("button", { type: "button", role: "option", class: "ds-menu-op", text: t });
        if (est.malas.indexOf(t) !== -1 || est.descartes.indexOf(t) !== -1) { b.disabled = true; b.classList.add(est.malas.indexOf(t) !== -1 ? "incorrecta" : "eliminada"); }
        b.addEventListener("click", function () {
          if (fase !== "juego" || b.disabled) return;
          elegida = t; hueco.textContent = t; hueco.classList.add("lleno");
          menu.hidden = true; hueco.setAttribute("aria-expanded", "false");
          DDH.sonar("clic"); habilitar(true);
        });
        menu.appendChild(b);
      });
      hueco.addEventListener("click", function () {
        if (fase !== "juego") return;
        menu.hidden = !menu.hidden; hueco.setAttribute("aria-expanded", menu.hidden ? "false" : "true"); DDH.sonar("papel");
      });
      cont.appendChild(menu);
      if (!est.resuelto) { menu.hidden = false; hueco.setAttribute("aria-expanded", "true"); }
      A.descartar = function () {
        var c = DDH.$$(".ds-menu-op", menu).filter(function (x) { return !x.disabled && x.textContent !== palabra; });
        if (c.length <= 1) return false;
        var x = DDH.azar.uno(c); est.descartes.push(x.textContent); x.disabled = true; x.classList.add("eliminada");
        if (elegida === x.textContent) { elegida = null; hueco.textContent = "▾ elige"; hueco.classList.remove("lleno"); habilitar(false); }
        return true;
      };
      if (est.resuelto) { hueco.classList.add("correcta"); hueco.disabled = true; return; }
      cont.appendChild(barraConfirmar("Confirmar", function () {
        if (!elegida) return;
        var r = registrarIntento(elegida === palabra, elegida);
        if (r === "bien") { hueco.classList.add("correcta"); hueco.disabled = true; menu.hidden = true; animarRefran(cont); fase = "resuelto"; later(function () { cerrar(false); }, 900); return; }
        est.malas.push(elegida);
        DDH.$$(".ds-menu-op", menu).forEach(function (x) { if (x.textContent === elegida) { x.disabled = true; x.classList.add("incorrecta"); } });
        hueco.classList.add("sacude"); setTimeout(function () { hueco.classList.remove("sacude"); }, 450);
        hueco.textContent = "▾ elige"; hueco.classList.remove("lleno"); elegida = null; habilitar(false); actualizarFichas();
        menu.hidden = false;
        if (r === "fin") { hueco.textContent = palabra; hueco.classList.add("correcta", "revelada"); hueco.disabled = true; menu.hidden = true; fase = "resuelto"; later(function () { cerrar(false); }, 1100); }
      }));
    }

    // A2 / A3 · Arrastrar palabras u ordenar segmentos (con alternativa táctil)
    function aArrastre(mec) {
      var cont = A.cont;
      var esperado = mec === "ordenar" ? it.segmentos.slice() : it.huecos.slice();
      var linea = el("p", { class: "ds-refran-linea ds-linea-" + mec });
      var slots = [];
      if (mec === "ordenar") {
        esperado.forEach(function (s, i) { var h = el("span", { class: "ds-hueco", "data-i": i, tabindex: "0", role: "button", "aria-label": "Espacio " + (i + 1) }); slots.push(h); linea.appendChild(h); });
      } else {
        var texto = A.ref.texto, pos = 0;
        esperado.forEach(function (pal, i) {
          var re = new RegExp("(^|[\\s,¿¡«])(" + pal + ")(?=[\\s,.!?»]|$)");
          var resto = texto.slice(pos), m = re.exec(resto);
          var corte = pos + m.index + m[1].length;
          linea.appendChild(document.createTextNode(texto.slice(pos, corte)));
          var h = el("span", { class: "ds-hueco", "data-i": i, tabindex: "0", role: "button", "aria-label": "Espacio " + (i + 1) });
          slots.push(h); linea.appendChild(h);
          pos = corte + pal.length;
        });
        linea.appendChild(document.createTextNode(texto.slice(pos)));
      }
      cont.appendChild(linea);
      cont.appendChild(el("p", { class: "ds-ayuda-gesto", text: "Arrastra las tarjetas a los espacios, o tócalas para ponerlas en orden. Toca un espacio lleno para devolver la tarjeta." }));
      var banco = el("div", { class: "ds-banco" });
      var fichasTexto = J.orden[pl.id] || (J.orden[pl.id] = azItem("o").mezclar(mec === "ordenar" ? it.segmentos.slice() : it.huecos.concat(it.palabras)));
      var colocadas = slots.map(function () { return null; });   // índice de ficha
      var chips = fichasTexto.map(function (t, i) {
        var c = el("button", { type: "button", class: "ds-ficha", "data-i": i, text: t });
        c.style.setProperty("--g", ((i * 37) % 9 - 4) + "deg");
        banco.appendChild(c);
        return c;
      });
      cont.appendChild(banco);

      function pintar() {
        slots.forEach(function (h, i) {
          var f = colocadas[i];
          h.textContent = f === null ? "" : fichasTexto[f];
          h.classList.toggle("lleno", f !== null);
          h.classList.toggle("fijo", est.fijos.indexOf(i) !== -1);
        });
        chips.forEach(function (c, i) { c.classList.toggle("usada", colocadas.indexOf(i) !== -1); c.disabled = colocadas.indexOf(i) !== -1 || est.descartes.indexOf(i) !== -1 || fase !== "juego"; c.classList.toggle("eliminada", est.descartes.indexOf(i) !== -1); });
        habilitar(fase === "juego" && colocadas.every(function (x) { return x !== null; }));
      }
      function poner(fi, si) {
        if (fase !== "juego") return;
        if (si === undefined || si === null) si = colocadas.indexOf(null);
        if (si < 0 || est.fijos.indexOf(si) !== -1) return;
        var antes = colocadas.indexOf(fi); if (antes !== -1) colocadas[antes] = null;
        colocadas[si] = fi;
        DDH.sonar("carta");
        slots[si].classList.remove("cae"); void slots[si].offsetWidth; slots[si].classList.add("cae");
        pintar();
      }
      slots.forEach(function (h, i) {
        function quitar() { if (fase !== "juego" || est.fijos.indexOf(i) !== -1 || colocadas[i] === null) return; colocadas[i] = null; DDH.sonar("papel"); pintar(); }
        h.addEventListener("click", quitar);
        h.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); quitar(); } });
      });
      chips.forEach(function (c, i) { arrastrable(c, function () { poner(i); }, function (destino) { poner(i, destino ? +destino.getAttribute("data-i") : null); }); });
      // restaurar fijos
      est.fijos.forEach(function (si) { colocadas[si] = fichasTexto.indexOf(esperado[si]); });
      if (est.resuelto) { esperado.forEach(function (t, si) { colocadas[si] = fichasTexto.indexOf(t); }); }
      A.descartar = function () {
        if (mec === "ordenar") {
          if (esperado.length - est.fijos.length < 3) return false;
          // fija el primer segmento que aún no está bien puesto
          for (var si = 0; si < esperado.length; si++) {
            if (est.fijos.indexOf(si) === -1) {
              var fi = fichasTexto.indexOf(esperado[si]);
              var otro = colocadas.indexOf(fi); if (otro !== -1) colocadas[otro] = null;
              colocadas[si] = fi; est.fijos.push(si); pintar(); return true;
            }
          }
          return false;
        }
        var libres = chips.map(function (c, i) { return i; }).filter(function (i) { return esperado.indexOf(fichasTexto[i]) === -1 && est.descartes.indexOf(i) === -1; });
        if (libres.length < 2) return false;
        var x = DDH.azar.uno(libres); est.descartes.push(x);
        var donde = colocadas.indexOf(x); if (donde !== -1) colocadas[donde] = null;
        pintar(); return true;
      };
      if (!est.resuelto) {
        cont.appendChild(barraConfirmar("Confirmar", function () {
          if (colocadas.some(function (x) { return x === null; })) return;
          var resp = colocadas.map(function (f) { return fichasTexto[f]; });
          var ok = resp.every(function (t, i) { return t === esperado[i]; });
          var r = registrarIntento(ok, resp.join(" | "));
          if (r === "bien") { slots.forEach(function (h) { h.classList.add("correcta"); }); fase = "resuelto"; pintar(); animarRefran(cont); later(function () { cerrar(false); }, 900); return; }
          // marcar errores: las bien puestas quedan fijas, las mal puestas vuelven al banco
          slots.forEach(function (h, i) {
            if (resp[i] === esperado[i]) { if (est.fijos.indexOf(i) === -1) est.fijos.push(i); }
            else { h.classList.add("mal"); (function (hh) { setTimeout(function () { hh.classList.remove("mal"); }, 700); })(h); colocadas[i] = null; }
          });
          actualizarFichas(); pintar();
          if (r === "fin") { esperado.forEach(function (t, si) { colocadas[si] = fichasTexto.indexOf(t); }); slots.forEach(function (h) { h.classList.add("correcta", "revelada"); }); fase = "resuelto"; pintar(); later(function () { cerrar(false); }, 1100); }
        }));
      }
      pintar();
    }

    function revelarA(cont, cajas) {
      DDH.$$(".ds-tarjeta", cajas).forEach(function (x) { x.disabled = true; if (x.textContent === it.final) x.classList.add("correcta", "revelada"); });
      var h = cont.querySelector(".ds-hueco-largo"); if (h) { h.textContent = it.final; h.classList.add("lleno"); }
      fase = "resuelto";
      later(function () { cerrar(false); }, 1100);
    }
    function animarRefran(cont) {
      var l = cont.querySelector(".ds-refran-linea");
      if (l) { l.classList.remove("celebra"); void l.offsetWidth; l.classList.add("celebra"); }
    }
    function actualizarFichas() {
      if (!accion) return;
      var viejo = accion.querySelector(".en-intentos-txt");
      if (viejo) viejo.replaceWith(fichas());
    }

    /* Arrastre con puntero (mouse y toque) + toque simple */
    function arrastrable(chip, alTocar, alSoltar) {
      var inicio = null, fantasma = null, moviendo = false, id = null;
      chip.addEventListener("pointerdown", function (ev) {
        if (chip.disabled || fase !== "juego" || (ev.button && ev.button > 0)) return;
        inicio = { x: ev.clientX, y: ev.clientY }; moviendo = false; id = ev.pointerId;
        try { chip.setPointerCapture(id); } catch (x) {}
      });
      chip.addEventListener("pointermove", function (ev) {
        if (!inicio || ev.pointerId !== id) return;
        var dx = ev.clientX - inicio.x, dy = ev.clientY - inicio.y;
        if (!moviendo && Math.sqrt(dx * dx + dy * dy) > 8) {
          moviendo = true;
          fantasma = chip.cloneNode(true); fantasma.classList.add("ds-fantasma");
          var r = chip.getBoundingClientRect();
          fantasma.style.width = r.width + "px";
          document.body.appendChild(fantasma);
          chip.classList.add("levantada");
        }
        if (moviendo) {
          fantasma.style.left = ev.clientX + "px"; fantasma.style.top = ev.clientY + "px";
          DDH.$$(".ds-hueco.sobre").forEach(function (h) { h.classList.remove("sobre"); });
          var d = destinoEn(ev.clientX, ev.clientY); if (d) d.classList.add("sobre");
        }
      });
      function fin(ev, cancelado) {
        if (!inicio || ev.pointerId !== id) return;
        var eraMov = moviendo;
        var d = eraMov && !cancelado ? destinoEn(ev.clientX, ev.clientY) : null;
        if (fantasma) { fantasma.remove(); fantasma = null; }
        chip.classList.remove("levantada");
        DDH.$$(".ds-hueco.sobre").forEach(function (h) { h.classList.remove("sobre"); });
        inicio = null; moviendo = false;
        if (cancelado) return;
        if (eraMov) { if (d) alSoltar(d); }
        else alTocar();
      }
      chip.addEventListener("pointerup", function (ev) { fin(ev, false); });
      chip.addEventListener("pointercancel", function (ev) { fin(ev, true); });
      chip.addEventListener("click", function (ev) { ev.preventDefault(); });
      chip.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); alTocar(); } });
    }
    function destinoEn(x, y) {
      var n = document.elementFromPoint(x, y);
      while (n && n !== document.body) { if (n.classList && n.classList.contains("ds-hueco")) return n; n = n.parentNode; }
      return null;
    }

    /* =======================================================
       MODALIDAD B · CORREGIR
       ======================================================= */
    function montarB() {
      var frase = it.frase.join(" ");
      var dos = el("div", { class: "ds-dos" }); zona.appendChild(dos);
      dos.appendChild(vinetaPersonaje(it.esc, it.quien, est.resuelto ? "feliz" : "picaro", "explica", "Como dice el dicho: «" + frase + "».", it.contexto));
      var cont = el("div", { class: "ds-panel" });
      dos.appendChild(cont);
      cont.appendChild(el("p", { class: "ds-paso", html: "<b>1.</b> Toca la parte del refrán que está <b>equivocada</b>." }));
      var linea = el("p", { class: "ds-refran-linea ds-tokens" });
      var tokens = it.frase.map(function (t, i) {
        var b = el("button", { type: "button", class: "ds-token", text: t, "data-i": i });
        linea.appendChild(b);
        linea.appendChild(document.createTextNode(" "));
        return b;
      });
      cont.appendChild(linea);
      var paso2 = el("div", { class: "ds-paso2", hidden: true });
      paso2.appendChild(el("p", { class: "ds-paso", html: "<b>2.</b> ¿Por cuál la cambias?" }));
      var ops = J.orden[pl.id] || (J.orden[pl.id] = azItem("o").mezclar(it.opciones.slice()));
      var cajas = el("div", { class: "ds-opciones" });
      var tok = null, opc = null;
      var botonesOp = ops.map(function (t, i) {
        var b = el("button", { type: "button", class: "ds-tarjeta", "data-letra": "ABCD"[i], text: t });
        if (est.descartes.indexOf(t) !== -1) { b.disabled = true; b.classList.add("eliminada"); }
        b.addEventListener("click", function () {
          if (fase !== "juego" || b.disabled) return;
          opc = t; DDH.sonar("carta");
          botonesOp.forEach(function (x) { x.classList.toggle("elegida", x === b); });
          if (tok !== null) tokens[tok].textContent = t;
          habilitar(tok !== null);
        });
        cajas.appendChild(b); return b;
      });
      paso2.appendChild(cajas);
      cont.appendChild(paso2);

      tokens.forEach(function (b, i) {
        if ((est.okTokens || []).indexOf(i) !== -1) { b.classList.add("valida"); b.disabled = true; }
        b.addEventListener("click", function () {
          if (fase !== "juego" || b.disabled) return;
          if (it.variantes && it.variantes[i]) {
            // variante legítima: se explica y no se penaliza
            b.classList.add("valida"); b.disabled = true;
            est.okTokens = (est.okTokens || []).concat([i]);
            R.variantesConsultadas++;
            DDH.sonar("ayuda");
            dlg.decir(it.variantes[i] + " Busca otra parte.", { pose: "aconsejando" });
            return;
          }
          if (tok !== null) tokens[tok].textContent = it.frase[tok];
          tok = i; DDH.sonar("clic");
          tokens.forEach(function (x) { x.classList.toggle("elegido", x === b); });
          if (opc !== null) b.textContent = opc;
          paso2.hidden = false; verAbajo(paso2);
          habilitar(opc !== null);
        });
      });
      A.descartar = function () {
        var c = botonesOp.filter(function (x) { return !x.disabled && it.aceptadas.indexOf(x.textContent) === -1; });
        if (c.length < 2) return false;
        var x = DDH.azar.uno(c); est.descartes.push(x.textContent); x.disabled = true; x.classList.add("eliminada"); x.classList.remove("elegida");
        if (opc === x.textContent) { opc = null; if (tok !== null) tokens[tok].textContent = it.frase[tok]; habilitar(false); }
        return true;
      };
      if (est.resuelto) { mostrarCorreccion(tokens); return; }
      cont.appendChild(barraConfirmar("Confirmar corrección", function () {
        if (tok === null || opc === null) return;
        var ok = tok === it.mal && it.aceptadas.indexOf(opc) !== -1;
        var r = registrarIntento(ok, { fragmento: tok, texto: it.frase[tok], reemplazo: opc });
        if (r === "bien") { tokens[tok].classList.remove("elegido"); tokens[tok].classList.add("correcta"); tokens.forEach(function (x) { x.disabled = true; }); botonesOp.forEach(function (x) { x.disabled = true; }); fase = "resuelto"; animarRefran(cont); later(function () { cerrar(false); }, 900); return; }
        // error: explicar qué falló
        if (tok !== it.mal) {
          tokens[tok].textContent = it.frase[tok];
          tokens[tok].classList.add("mal"); (function (t) { setTimeout(function () { t.classList.remove("mal"); }, 800); })(tokens[tok]);
          dlg.decir("Esa parte estaba bien. El error está en otra parte del refrán." + (r === "otra" ? " Te queda un intento." : ""), { pose: "pensando" });
        } else {
          botonesOp.forEach(function (x) { if (x.textContent === opc) { x.disabled = true; x.classList.add("incorrecta"); x.classList.remove("elegida"); } });
          tokens[tok].textContent = it.frase[tok];
          dlg.decir("¡Encontraste la parte equivocada! Pero ese reemplazo no calza." + (r === "otra" ? " Te queda un intento." : ""), { pose: "pensando" });
        }
        tokens.forEach(function (x) { x.classList.remove("elegido"); });
        botonesOp.forEach(function (x) { x.classList.remove("elegida"); });
        tok = null; opc = null; habilitar(false); actualizarFichas();
        if (r === "fin") { mostrarCorreccion(tokens); fase = "resuelto"; later(function () { cerrar(false); }, 1100); }
      }));
    }
    function mostrarCorreccion(tokens) {
      tokens.forEach(function (x, i) { x.disabled = true; x.textContent = i === it.mal ? it.aceptadas[0] : it.frase[i]; if (i === it.mal) x.classList.add("correcta", "revelada"); });
    }

    /* =======================================================
       MODALIDAD C · APLICAR
       ======================================================= */
    function montarC() {
      var base = DDH.Historieta.reparto(it.reparto, DDH.Historieta.hash(it.id) + e.semilla, J.orden[pl.id + "h"]);
      var az = azItem("c");
      var tira = el("div", { class: "en-tira n" + it.problema.length });
      zona.appendChild(tira);
      var resto = el("div", { class: "ds-panel ds-panel-c" });
      zona.appendChild(resto);
      var n = 0;
      function vineta(v, sinAnim) { n++; return DDH.Historieta.dibujar(v, { id: it.id }, base, az, n, { sinAnim: sinAnim }); }

      if (est.resuelto) {
        it.problema.forEach(function (v) { tira.appendChild(vineta(v, true)); });
        (est.elecciones || []).forEach(function (ref) { consecuencia(ref, true); });
        if (!est.elecciones || !est.elecciones.some(function (r) { return r === it.ref; })) consecuencia(it.ref, true, true);
        return;
      }
      var k = 0;
      function sigProblema() {
        tira.appendChild(vineta(it.problema[k])); k++;
        DDH.sonar("pagina");
        resto.innerHTML = "";
        if (k < it.problema.length) {
          var b = DDH.boton("Siguiente viñeta", { icono: "flecha", estilo: "amarillo", alClic: sigProblema });
          var fila = el("div", { class: "en-acciones" }, [b]); resto.appendChild(fila); verAbajo(fila);
        } else later(pregunta, 800);
      }
      sigProblema();

      function pregunta() {
        if (fase !== "juego") return;
        var caja = el("div", { class: "en-pregunta aparece ds-preg-c" });
        caja.appendChild(el("h2", { class: "en-preg-titulo", text: it.pregunta }));
        var ops = J.orden[pl.id] || (J.orden[pl.id] = azItem("o").mezclar(it.opciones.map(function (x) { return x.ref; })));
        var lista2 = el("div", { class: "en-alternativas ds-alt-c" });
        var elegida = null, bots = [];
        ops.forEach(function (rid, i) {
          var b = el("button", { type: "button", class: "alternativa en-alt", "data-letra": "ABC"[i], "data-id": rid }, [el("span", { text: "«" + DDH.refranPorId(rid).texto + "»" })]);
          if ((est.elecciones || []).indexOf(rid) !== -1) { b.disabled = true; b.classList.add("incorrecta"); }
          if (est.descartes.indexOf(rid) !== -1) { b.disabled = true; b.classList.add("eliminada"); }
          b.addEventListener("click", function () {
            if (b.disabled || fase !== "juego") return;
            elegida = rid; DDH.sonar("clic");
            bots.forEach(function (x) { x.classList.toggle("elegida", x === b); });
            habilitar(true);
          });
          bots.push(b); lista2.appendChild(b);
        });
        caja.appendChild(lista2);
        caja.appendChild(barraConfirmar("Dar este consejo", function () {
          if (!elegida) return;
          est.elecciones = (est.elecciones || []).concat([elegida]);
          var ok = elegida === it.ref;
          var r = registrarIntento(ok, elegida);
          caja.remove(); accion = null;
          fase = "consecuencia";
          consecuencia(elegida, false, false, function () {
            if (r === "bien") { fase = "resuelto"; cerrar(false); }
            else if (r === "otra") { fase = "juego"; pregunta(); }
            else { consecuencia(it.ref, false, true, function () { fase = "resuelto"; cerrar(false); }); }
          });
        }));
        resto.appendChild(caja);
        A.descartar = function () {
          var c = bots.filter(function (x) { return !x.disabled && x.getAttribute("data-id") !== it.ref; });
          if (c.length <= 1) return false;
          var x = DDH.azar.uno(c); est.descartes.push(x.getAttribute("data-id")); x.disabled = true; x.classList.add("eliminada"); x.classList.remove("elegida");
          if (elegida === x.getAttribute("data-id")) { elegida = null; habilitar(false); }
          return true;
        };
        dlg.decir(it.pregunta + " Elige un refrán y la historia seguirá según tu consejo.", { pose: "pensando" });
        later(function () { try { caja.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (x) {} }, 100);
      }

      function consecuencia(ref, sinAnim, esCorrectaRevelada, alTerminar) {
        var op = it.opciones.filter(function (x) { return x.ref === ref; })[0];
        var bloque = el("div", { class: "ds-desenlace " + (op.bueno ? "bueno" : "malo") + (esCorrectaRevelada ? " revelado" : "") });
        bloque.appendChild(el("div", { class: "ds-desenlace-titulo" }, [
          el("span", { class: "cartucho", text: esCorrectaRevelada ? "Así terminaba con el buen consejo…" : "Tu consejo: «" + DDH.refranPorId(ref).texto + "»" })
        ]));
        var t2 = el("div", { class: "en-tira n" + op.vinetas.length });
        bloque.appendChild(t2);
        resto.appendChild(bloque);
        if (sinAnim) { op.vinetas.forEach(function (v) { t2.appendChild(vineta(v, true)); }); sellar(); if (alTerminar) alTerminar(); return; }
        var j = 0;
        (function paso() {
          if (!vivo) return;
          var c = vineta(op.vinetas[j]); t2.appendChild(c); j++;
          DDH.sonar("pagina");
          try { c.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (x) {}
          if (j < op.vinetas.length) later(paso, 1700);
          else later(function () { sellar(); if (alTerminar) alTerminar(); }, 1500);
        })();
        function sellar() {
          bloque.appendChild(el("span", { class: "ds-sello-final " + (op.bueno ? "ok" : "mal"), text: op.bueno ? "¡BUEN CONSEJO!" : "¡MAL CONSEJO!" }));
        }
      }
    }

    /* ---------- Ayudas ---------- */
    function usarAyuda(a) {
      if (!it || est.resuelto) { dlg.decir("Este desafío ya está resuelto. Guarda la ayuda para el siguiente.", { pose: "aconsejando" }); return false; }
      if (a.clave === "pista") {
        R.ayudas.pista++; reg.ayudas++;
        dlg.decir("Pista: " + it.pista, { pose: "aconsejando" }); DDH.guardarPartida(); return true;
      }
      if (a.clave === "descarte") {
        if (fase !== "juego" || !A.descartar) { dlg.decir("Espera a que aparezcan las alternativas y después usa las tijeras.", { pose: "sorprendido" }); return false; }
        var ok = A.descartar();
        if (!ok) { dlg.decir("Aquí ya no hay nada que recortar. ¡Tú puedes!", { pose: "aconsejando" }); return false; }
        R.ayudas.descarte++; reg.ayudas++;
        DDH.sonar("papel"); DDH.lanzarOnomatopeya(ctx.pagina, "¡ZAS!", { x: 50, y: 50 });
        dlg.decir(pl.tipo === "A" && pl.mec === "ordenar" ? "¡Zas! Dejé un trozo del refrán en su lugar." : "¡Zas! Recorté una opción que no corresponde.", { pose: "senalando" });
        DDH.guardarPartida(); return true;
      }
      if (a.clave === "herradura") {
        if (e.protegido) { dlg.decir("Ya tienes una herradura puesta. ¡No seas tan supersticioso!", { pose: "riendose" }); return false; }
        e.protegido = true; R.ayudas.herradura++;
        dlg.decir("¡La herradura de la suerte! Si fallas los dos intentos, no se marchitará tu copihue.", { pose: "celebrando" });
        DDH.guardarPartida(); return true;
      }
      if (a.clave === "comodin") {
        if (fase !== "juego") { dlg.decir("Espera a que aparezca la pregunta y después abro el Refranero.", { pose: "sorprendido" }); return false; }
        R.ayudas = R.ayudas || {}; R.ayudas.comodin = (R.ayudas.comodin || 0) + 1; reg.ayudas++;
        est.resuelto = true; reg.resuelto = true; reg.acierto = 0; reg.asistido = true;
        DDH.Recompensas.alResolver(0, true);
        DDH.guardarPartida();
        mostrar();
        dlg.decir("Abrí el Refranero y ahí está la respuesta. Este desafío queda como resuelto con ayuda.", { pose: "explicando" });
        return true;
      }
      return false;
    }

    /* ---------- Modo docente ---------- */
    function panelDocente() {
      var p = el("div", { class: "jp-docente" }, [el("strong", { text: "Docente: " })]);
      p.appendChild(DDH.boton("Ver respuesta", { clase: "jp-b", alClic: function () {
        var t = pl.tipo === "A" ? (pl.mec === "fragmento" ? it.final : pl.mec === "opciones" ? it.huecos[0] : (pl.mec === "ordenar" ? it.segmentos.join(" / ") : it.huecos.join(", "))) :
          pl.tipo === "B" ? it.frase[it.mal] + " → " + it.aceptadas.join(" o ") : DDH.refranPorId(it.ref).texto;
        dlg.decir("Respuesta: " + t, { pose: "senalando", instantaneo: true });
      } }));
      contenedor.appendChild(p);
    }

    mostrar();
    if (DDH.docente) panelDocente();
    tic();

    return {
      usarAyuda: usarAyuda,
      reanudar: function () { if (!sinVidas) return; sinVidas = false; ponerSiguiente(false); },
      destruir: function () { vivo = false; timers.forEach(clearTimeout); clearTimeout(tReloj); dons.forEach(function (d) { d.destruir(); }); if (ro) ro.disconnect(); },
      reiniciarRonda: function () {
        R.reintentos = (R.reintentos || 0) + 1;
        J.actual = 0;
        lista.forEach(function (p) { delete J.estado[p.id]; delete J.orden[p.id]; if (R.desafios[p.id]) { R.desafios[p.id].resuelto = false; R.desafios[p.id].acierto = null; } });
        DDH.guardarPartida();
      }
    };
  }

  DDH.JuegoDesafios = {
    montar: montar,
    plan: plan,
    cantidad: function (e, r) { return plan(e)[r - 1].length; }
  };
})();
