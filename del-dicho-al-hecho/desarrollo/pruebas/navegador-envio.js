/* =========================================================
   Pruebas del envío de informes en un navegador real, con pantalla
   táctil de celular (390×844) y el servidor local de prueba.
   · código de sesión inválido / válido
   · sin conexión: resultados guardados, reintento sin duplicar
   · respuesta perdida: se confirma por verificación independiente
   · servidor que miente («ok» sin guardar): NO se muestra éxito
   · servidor caído y reconexión automática (evento «online»)
   · modo práctica: no envía nada
   Uso: servidor del juego en 8765 + node pruebas/servidor-local.js 8766, luego
        NODE_PATH=… node pruebas/navegador-envio.js
   ========================================================= */
"use strict";
const { chromium, devices } = require("playwright");
const URL = process.env.URL || "http://localhost:8765/index.html";
const SERVIDOR = process.env.SERVIDOR || "http://127.0.0.1:8766/macros/s/PRUEBA/exec";
const BASE = SERVIDOR.replace(/\/macros.*/, "");
const CAPTURAS = process.env.CAPTURAS || "";
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, mal = 0;
const log = (t) => console.log("  · " + t);
function revisar(c, t) { if (c) { ok++; console.log("  ✓ " + t); } else { mal++; console.log("  ✗ " + t); } }
const control = (m) => fetch(BASE + "/__control?modo=" + m);
const estado = async () => (await fetch(BASE + "/__estado")).json();

/* Simula en la página una partida evaluada terminada (respuestas reales del banco) */
function simularEnPagina(args) {
  var e = DDH.nuevaPartida(args.jugador, { modo: args.modo, sesion: args.modo === "evaluada" ? { codigo: "PRUEBA-LMB", verificada: true } : null });
  var reg = { etapa1: { pares: {}, tiempoMs: 600000 }, etapa2: { situaciones: {}, tiempoMs: 700000 }, etapa3: { desafios: {}, tiempoMs: 800000 } };
  var k = 0;
  e.plan.pares.forEach(function (r) { r.refranes.forEach(function (id) { var dos = k++ % 3 === 0; reg.etapa1.pares[id] = { id: id, encontrado: true, errores: dos ? 1 : 0, asistido: false, intentos: dos ? [{ significado: r.senuelos[0], ok: false }, { significado: id, ok: true }] : [{ significado: id, ok: true }] }; }); });
  e.plan.contexto.forEach(function (r) { r.items.forEach(function (it) { reg.etapa2.situaciones[it.id] = { id: it.id, refran: it.refran, resuelta: true, acierto: 1, errores: 0, asistido: false, elecciones: [it.refran] }; }); });
  e.plan.desafios.forEach(function (r) { r.forEach(function (pl) {
    var it = DDH.Banco.item(pl.tipo, pl.id), v;
    if (pl.tipo === "A") v = pl.mec === "fragmento" ? it.final : pl.mec === "opciones" ? it.huecos[0] : pl.mec === "ordenar" ? it.segmentos.join(" | ") : it.huecos.join(" | ");
    else if (pl.tipo === "B") v = { fragmento: it.mal, texto: it.frase[it.mal], reemplazo: it.aceptadas[0] };
    else v = it.ref;
    reg.etapa3.desafios[pl.id] = { id: pl.id, refran: pl.refran, tipo: pl.tipo, mecanica: pl.mec || null, resuelto: true, acierto: 1, errores: 0, asistido: false, respuestas: [v] };
  }); });
  e.registro = reg; e.terminada = true; e.etapasCompletas = [1, 2, 3]; e.fin = new Date().toISOString();
  e.inicio = new Date(Date.now() - 40 * 60000).toISOString();
  DDH.guardarPartida();
  return { id: e.id, nota: DDH.Puntaje.calcular(e).nota };
}

(async () => {
  const navegador = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  const contexto = await navegador.newContext(Object.assign({}, devices["Pixel 7"], { viewport: { width: 390, height: 844 } }));
  const p = await contexto.newPage();
  const errores = [];
  p.on("pageerror", (e) => errores.push(e.message));
  await p.route("**/config.js*", (r) => r.fulfill({ contentType: "application/javascript", body: "window.DDH_CONFIG = { urlServidor: " + JSON.stringify(SERVIDOR) + ", permitirPractica: true, esperaServidor: 15 };" }));
  const ev = (f, a) => p.evaluate(f, a);
  const foto = async (n) => { if (CAPTURAS) await p.screenshot({ path: CAPTURAS + "/movil-" + n + ".png" }); };
  const estadoPanel = () => ev(() => { var x = document.querySelector(".envio-panel"); return x ? { e: x.getAttribute("data-estado"), t: x.textContent } : null; });
  async function esperarPanel(estados, ms) {
    const fin = Date.now() + (ms || 60000);
    while (Date.now() < fin) { const s = await estadoPanel(); if (s && estados.indexOf(s.e) !== -1) return s; await espera(400); }
    return await estadoPanel();
  }
  const jugador = { nombres: "Matías Ignacio", apellidos: "Tapia Fuentes", curso: "1° Medio D" };

  await p.goto(URL);
  await p.waitForSelector(".escena-portada");
  await ev(() => localStorage.clear());

  console.log("\nCupón con pantalla táctil");
  await p.getByRole("button", { name: /Nueva partida/ }).tap();
  await p.waitForSelector("#nombres");
  await p.tap("#nombres"); await p.fill("#nombres", jugador.nombres);
  await p.tap("#apellidos"); await p.fill("#apellidos", jugador.apellidos);
  await p.selectOption("#curso", jugador.curso);
  await p.tap('label[for="modo-evaluada"]');
  await p.tap("#codigo"); await p.fill("#codigo", "CODIGO-MALO");
  await p.getByRole("button", { name: /Listo, a la aventura/ }).tap();
  await espera(2500);
  const err = await ev(() => ({ esc: DDH.escenaActual(), msg: document.querySelector(".cupon-codigo .campo-error").textContent }));
  revisar(err.esc === "registro" && /sesión|código/i.test(err.msg), "código inválido: no deja empezar («" + err.msg + "»)");
  await foto("codigo-invalido");
  await p.fill("#codigo", "PRUEBA-LMB");
  await p.getByRole("button", { name: /Listo, a la aventura/ }).tap();
  await p.waitForSelector(".escena-indice", { timeout: 20000 });
  revisar(await ev(() => DDH.estado.modo === "evaluada" && DDH.estado.sesion.verificada), "código válido: partida evaluada");
  await espera(1200);
  await p.locator(".capitulo-boton").first().tap();
  await espera(1500);
  revisar(await ev(() => DDH.escenaActual() !== "indice"), "la navegación táctil abre la etapa 1 (" + await ev(() => DDH.escenaActual()) + ")");
  await foto("etapa1");

  console.log("\nSin conexión al terminar");
  const s1 = await ev(simularEnPagina, { jugador, modo: "evaluada" });
  await contexto.setOffline(true);
  await ev(() => DDH.ir("resultados"));
  let pan = await esperarPanel(["pendiente", "confirmado"], 60000);
  await foto("sin-conexion");
  revisar(pan && pan.e === "pendiente" && !/enviado correctamente/i.test(pan.t), "sin conexión: queda pendiente y NO dice «enviado correctamente»");
  const ls1 = await ev(() => ({ bandeja: JSON.parse(localStorage.getItem("ddh_envios") || "[]").length, nombres: /Matías/.test(JSON.stringify(localStorage)) }));
  revisar(ls1.bandeja === 1 && ls1.nombres, "resultados guardados en el dispositivo para reintentar");
  await contexto.setOffline(false);
  await p.getByRole("button", { name: /Reintentar envío/ }).tap();
  pan = await esperarPanel(["confirmado"], 60000);
  await foto("reintento-confirmado");
  revisar(pan && pan.e === "confirmado", "al volver la conexión, «Reintentar envío» confirma el informe");
  const ls2 = await ev(() => ({ bandeja: localStorage.getItem("ddh_envios"), datos: JSON.stringify(localStorage) }));
  revisar(!ls2.bandeja && !/Matías|Tapia/.test(ls2.datos), "tras confirmar se eliminan la bandeja y los nombres guardados");
  let est = await estado();
  revisar(est.filas.filter((f) => f[12] === s1.id).length === 1 && est.filas.find((f) => f[12] === s1.id)[10] === s1.nota, "una sola fila en la planilla, con la nota correcta (" + s1.nota + ")");

  console.log("\nRespuesta perdida (el servidor guardó, pero la respuesta no llegó)");
  await control("perderRespuesta");
  const s2 = await ev(simularEnPagina, { jugador, modo: "evaluada" });
  await ev(() => DDH.ir("resultados"));
  pan = await esperarPanel(["confirmado", "pendiente"], 60000);
  revisar(pan.e === "confirmado", "se confirma por la verificación independiente");
  await control("normal");
  await ev((id) => { DDH.Envio.encolar(DDH.estado); return id; }, s2.id);
  est = await estado();
  revisar(est.filas.filter((f) => f[12] === s2.id).length === 1, "sin duplicados en la planilla");

  console.log("\nServidor que responde «ok» sin guardar");
  await control("mentir");
  const s3 = await ev(simularEnPagina, { jugador, modo: "evaluada" });
  await ev(() => DDH.ir("resultados"));
  pan = await esperarPanel(["confirmado", "pendiente"], 60000);
  await foto("no-verificado");
  revisar(pan.e === "pendiente" && !/enviado correctamente/i.test(pan.t), "sin verificación no se muestra «Informe enviado correctamente»");
  await control("normal");

  console.log("\nReintento desde la portada y reconexión automática");
  await ev(() => DDH.ir("portada"));
  await p.waitForSelector(".envio-aviso", { timeout: 10000 });
  await foto("portada-pendientes");
  revisar(true, "la portada avisa que hay informes pendientes");
  await p.getByRole("button", { name: /Enviar ahora/ }).tap();
  let fin = Date.now() + 40000;
  while (Date.now() < fin && await ev(() => localStorage.getItem("ddh_envios"))) await espera(500);
  revisar(!(await ev(() => localStorage.getItem("ddh_envios"))), "«Enviar ahora» confirma el informe pendiente");
  est = await estado();
  revisar(est.filas.some((f) => f[12] === s3.id), "el informe quedó en la planilla");

  await control("caido");
  const s4 = await ev(simularEnPagina, { jugador, modo: "evaluada" });
  await ev(() => DDH.ir("resultados"));
  pan = await esperarPanel(["pendiente", "confirmado"], 60000);
  revisar(pan.e === "pendiente", "servidor caído: queda pendiente");
  await p.reload();
  await p.waitForSelector(".escena-portada");
  revisar(await ev(() => DDH.Envio.bandeja().length === 1), "el pendiente sobrevive a recargar la página");
  await control("normal");
  await ev(() => window.dispatchEvent(new Event("online")));
  fin = Date.now() + 40000;
  while (Date.now() < fin && await ev(() => DDH.Envio.bandeja().length)) await espera(500);
  est = await estado();
  revisar(est.filas.some((f) => f[12] === s4.id) && !(await ev(() => DDH.Envio.bandeja().length)), "al reconectarse se envía solo");

  console.log("\nModo práctica");
  const antes = (await estado()).contadores.post;
  await ev(simularEnPagina, { jugador, modo: "practica" });
  await ev(() => DDH.ir("resultados"));
  await p.waitForSelector(".envio-panel.practica");
  await espera(3000);
  await foto("practica");
  revisar((await estado()).contadores.post === antes && !(await ev(() => DDH.Envio.bandeja().length)), "la práctica no envía nada ni queda en la bandeja");
  revisar(await ev(() => DDH.Envio.encolar(DDH.estado) === null), "la práctica no puede encolarse como evaluación");

  revisar(!errores.length, "sin errores de JavaScript" + (errores.length ? ": " + errores.join(" | ") : ""));
  console.log("\nResultado: " + ok + " pruebas correctas, " + mal + " con fallas.");
  await navegador.close();
  process.exit(mal ? 1 : 0);
})().catch((e) => { console.error("✗ " + e.stack); process.exit(1); });
