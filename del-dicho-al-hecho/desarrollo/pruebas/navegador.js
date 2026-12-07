/* Prueba de punta a punta en un navegador real (Playwright + Chrome).
   Juega una partida completa tocando la interfaz, con errores, pista, comodín,
   pérdida de todos los copihues, recuperación y «Continuar partida» tras recargar.
   Compara la nota que muestra la pantalla final con la calculada a mano.
   Uso: python3 -m http.server 8765 (en la carpeta del juego) y luego
        NODE_PATH=<ruta a node_modules con playwright> node pruebas/navegador.js [--perfecta]   */
"use strict";
const { chromium } = require("playwright");
const URL = process.env.URL || "http://localhost:8765/index.html";
const SERVIDOR = process.env.SERVIDOR || "http://127.0.0.1:8766/macros/s/PRUEBA/exec";
const PERFECTA = process.argv.includes("--perfecta");
const CAPTURAS = process.env.CAPTURAS || "";
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  global.navegador = null;
  const navegador = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  const pagina = await navegador.newPage({ viewport: { width: 1100, height: 900 } });
  // el juego apunta al servidor de prueba (en GitHub, config.js trae la URL real)
  await pagina.route("**/config.js*", (r) => r.fulfill({ contentType: "application/javascript", body: "window.DDH_CONFIG = { urlServidor: " + JSON.stringify(SERVIDOR) + ", permitirPractica: true, esperaServidor: 30 };" }));
  global.paginaPrueba = pagina;
  const errores = [];
  pagina.on("pageerror", (e) => errores.push(e.message));
  pagina.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
  const ev = (f, a) => pagina.evaluate(f, a);
  const boton = async (re, t) => {
    const b = pagina.getByRole("button", { name: re }).first();
    await b.waitFor({ state: "visible", timeout: t || 15000 });
    for (let k = 0; k < 4; k++) {
      await espera(1000);
      const antes = await ev(() => DDH.escenaActual());
      if (!(await b.isVisible().catch(() => false))) return;
      await b.click({ force: true }).catch(() => {});
      await espera(1300);
      const despues = await ev(() => DDH.escenaActual());
      if (despues !== antes || !(await b.isVisible().catch(() => false))) return;
    }
  };
  const tocar = async (sel) => { await pagina.waitForSelector(sel, { timeout: 20000 }); await ev((q) => document.querySelector(q).click(), sel); };
  const captura = async (n) => { if (CAPTURAS) await pagina.screenshot({ path: CAPTURAS + "/" + n + ".png", fullPage: false }); };
  const log = (t) => console.log("  · " + t);
  const esperado = {}; // habilidad -> [puntajes]
  const anotar = (h, p) => (esperado[h] = esperado[h] || []).push(p);

  await pagina.goto(URL);
  await pagina.waitForSelector(".escena-portada");
  await ev(() => localStorage.clear());
  await boton(/Nueva partida/);
  await pagina.waitForSelector("#nombres");
  await pagina.fill("#nombres", "Josefa Antonia"); await pagina.fill("#apellidos", "Navegador Prueba"); await pagina.selectOption("#curso", "1° Medio B");
  await pagina.check("#modo-evaluada"); await pagina.fill("#codigo", "prueba-lmb");
  await captura("cupon");
  await pagina.getByRole("button", { name: /Listo, a la aventura/ }).click();
  await pagina.waitForSelector(".escena-indice", { timeout: 20000 });
  await espera(1200);
  const modo = await ev(() => ({ m: DDH.estado.modo, s: DDH.estado.sesion }));
  if (modo.m !== "evaluada" || !modo.s.verificada) throw new Error("No inició en modo evaluado con sesión verificada: " + JSON.stringify(modo));
  log("Cupón llenado: modo evaluación, código validado por el servidor");
  const idPartida = await ev(() => DDH.estado.id);
  log("Partida " + idPartida);
  await pagina.locator(".capitulo-boton").first().click();
  await boton(/Comenzar etapa/);
  await boton(/A jugar la ronda 1/);

  /* ---------- ETAPA 1 ---------- */
  for (let r = 1; r <= 3; r++) {
    await pagina.waitForSelector(".juego-pares .tarjeta");
    await espera(1500);
    const pr = await ev((r) => DDH.estado.plan.pares[r - 1], r);
    for (let i = 0; i < pr.refranes.length; i++) {
      const id = pr.refranes[i];
      let modo = "bien";
      if (!PERFECTA && r === 1 && i === 0) modo = "uno";      // 1 error y luego acierto → 50 %
      if (!PERFECTA && r === 2 && i === 1) modo = "dos";      // 2 errores (turno agotado) → 0 %
      const anclar = async () => { if (!(await pagina.locator(`[data-key="${id}:r"].ancla`).count())) { await tocar(`[data-key="${id}:r"]`); await espera(250); } };
      const intentar = async (sig, ms) => { await anclar(); await tocar(`[data-key="${sig}:s"]`); await espera(250); await tocar(".jp-confirmar"); await espera(ms); };
      if (modo === "uno") await intentar(pr.senuelos[0], 1700);
      if (modo === "dos") { await intentar(pr.senuelos[0], 1700); await intentar(pr.senuelos[1], 2400); }
      await intentar(id, 1300);
      anotar("interpretacion", modo === "bien" ? 1 : modo === "uno" ? 0.5 : 0);
    }
    if (r === 1) await captura("e1-tablero-resuelto");
    if (r < 3) await boton(new RegExp("A jugar la ronda " + (r + 1)), 20000);
  }
  log("Etapa 1 terminada");
  await boton(/Ir a la etapa 2/, 20000);
  await boton(/Comenzar etapa/);
  await boton(/A jugar la ronda 1/);

  /* ---------- ETAPA 2 ---------- */
  let recargado = false, sinVidasProbado = false;
  for (let r = 1; r <= 3; r++) {
    const n = await ev((r) => DDH.estado.plan.contexto[r - 1].items.length, r);
    for (let k = 0; k < n; k++) {
      await pagina.waitForSelector(".juego-enredos .en-tira .vineta");
      while (await pagina.locator(".en-seguir").count()) { await tocar(".en-seguir"); await espera(500); }
      await pagina.waitForSelector(".en-alt", { timeout: 15000 });
      await espera(400);
      const sit = await ev(() => { const J = DDH.estado.juego2; const id = J.seleccion[J.actual]; return { id, ok: DDH.Banco.item("S", id).correcta, alts: J.alternativas[id] }; });
      const malas = sit.alts.filter((x) => x !== sit.ok);
      let modo = "bien";
      if (!PERFECTA && r === 1 && k === 1) modo = "segundo";
      if (!PERFECTA && r === 2 && k === 0) modo = "comodin";
      if (!PERFECTA && r === 2 && k === 2) modo = "falla";
      if (!PERFECTA && r === 1 && k === 2) {
        // pista (no descuenta) en este ítem
        await tocar(".ayuda[aria-label^='Pista']"); await espera(600);
      }
      if (modo === "falla" && !sinVidasProbado) {
        // se deja con 1 copihue para provocar la recuperación
        await ev(() => { DDH.estado.vidas = 1; DDH.estado.protegido = false; DDH.hudActual.actualizar(); });
      }
      if (modo === "comodin") {
        await ev(() => { DDH.estado.ayudas.comodin = 1; DDH.hudActual.actualizar(); });
        await tocar(".ayuda[aria-label^='Refranero']"); await espera(500);
        await boton(/Sí, ábrelo/); await espera(1500);
        anotar("contexto", 0);
      } else {
        if (modo === "segundo" || modo === "falla") { await tocar(`.en-alt[data-id="${malas[0]}"]`); await tocar(".en-confirmar"); await espera(900); }
        if (modo === "falla") { await tocar(`.en-alt[data-id="${malas[1]}"]`); await tocar(".en-confirmar"); }
        else { await tocar(`.en-alt[data-id="${sit.ok}"]`); await tocar(".en-confirmar"); }
        anotar("contexto", modo === "bien" ? 1 : modo === "segundo" ? 0.5 : 0);
      }
      if (modo === "falla" && !sinVidasProbado) {
        await pagina.waitForSelector(".modal-recupera", { timeout: 20000 });
        await captura("recuperacion");
        const academico = () => JSON.stringify(Object.values(DDH.estado.registro.etapa2.situaciones).map((x) => [x.id, x.acierto, x.errores, x.asistido, x.resuelta, x.elecciones]));
        const antes = await ev(academico);
        for (const f of await pagina.locator(".recupera-flor").all()) { await f.click(); await espera(800); }
        await boton(/Seguir con la evaluación/);
        const despues = await ev((f) => ({ reg: (new Function("return (" + f + ")()"))(), vidas: DDH.estado.vidas, rec: DDH.estado.recuperaciones }), academico.toString());
        if (antes !== despues.reg) throw new Error("La recuperación modificó el registro académico");
        if (despues.vidas < 3 || despues.rec !== 1) throw new Error("La recuperación no devolvió los copihues");
        log("Recuperación de copihues: vidas " + despues.vidas + ", registro intacto");
        sinVidasProbado = true;
      }
      await pagina.waitForSelector(".en-siguiente", { timeout: 20000 });
      if (!PERFECTA && !recargado && r === 2 && k === 1) {
        // Continuar partida después de recargar la página
        const antes = await ev(() => ({ reg: JSON.stringify(DDH.estado.registro), id: DDH.estado.id }));
        await pagina.reload(); await pagina.waitForSelector(".escena-portada");
        await boton(/Continuar partida/);
        await pagina.waitForSelector(".juego-enredos");
        await espera(1200);
        const desp = await ev(() => ({ reg: JSON.stringify(DDH.estado.registro), id: DDH.estado.id, actual: DDH.estado.juego2.actual }));
        if (desp.id !== antes.id || desp.reg.length < antes.reg.length - 200) throw new Error("Continuar partida perdió datos");
        log("Continuar partida tras recargar: misma partida (" + desp.id + "), historieta " + (desp.actual + 1));
        recargado = true;
        await pagina.waitForSelector(".en-siguiente", { timeout: 20000 });
      }
      await tocar(".en-siguiente");
      await espera(1300);
    }
    if (r < 3) await boton(new RegExp("A jugar la ronda " + (r + 1)), 20000);
  }
  log("Etapa 2 terminada");
  await boton(/Ir a la etapa 3/, 20000);
  await boton(/Comenzar etapa/);
  await boton(/A jugar la ronda 1/);

  /* ---------- ETAPA 3 ---------- */
  const hab = { A: "completacion", B: "correccion", C: "aplicacion" };
  let fotoA = {};
  for (let r = 1; r <= 3; r++) {
    const n = await ev((r) => DDH.estado.plan.desafios[r - 1].length, r);
    for (let k = 0; k < n; k++) {
      await pagina.waitForSelector(".juego-desafios .ds-zona");
      await espera(900);
      const d = await ev(() => { const J = DDH.estado.juego3; const pl = J.plan[J.ronda - 1][J.actual]; return { pl, it: DDH.Banco.desafio(pl.tipo, pl.id) }; });
      const segundo = !PERFECTA && ((r === 1 && d.pl.tipo === "C" && !fotoA.c1) || (r === 2 && d.pl.tipo === "B" && !fotoA.b2));
      if (d.pl.tipo === "C" && r === 1) fotoA.c1 = true;
      if (d.pl.tipo === "B" && r === 2) fotoA.b2 = true;
      if (d.pl.tipo === "A") {
        const m = d.pl.mec;
        if (m === "fragmento") { await ev((t) => [...document.querySelectorAll(".ds-tarjeta")].find((x) => x.textContent === t).click(), d.it.final); }
        else if (m === "opciones") { await pagina.locator(".ds-menu-op", { hasText: new RegExp("^" + d.it.huecos[0] + "$") }).click(); }
        else {
          const orden = m === "ordenar" ? d.it.segmentos : d.it.huecos;
          for (const t of orden) { await pagina.locator(".ds-ficha:not(:disabled)", { hasText: t }).filter({ hasText: new RegExp("^" + t.replace(/[.*+?^${}()|[\]\\¿?¡!]/g, "\\$&") + "$") }).first().click(); await espera(250); }
        }
        if (!fotoA[m]) { await captura("e3-completar-" + m); fotoA[m] = true; }
        await tocar(".ds-confirmar"); anotar(hab.A, 1);
      } else if (d.pl.tipo === "B") {
        if (segundo) {
          await tocar(`.ds-token[data-i="${d.it.mal}"]`); await espera(300);
          const mala = d.it.opciones.find((o) => d.it.aceptadas.indexOf(o) === -1);
          await pagina.locator(".ds-opciones .ds-tarjeta", { hasText: mala }).first().click(); await tocar(".ds-confirmar"); await espera(1300);
        }
        await tocar(`.ds-token[data-i="${d.it.mal}"]`); await espera(300);
        await pagina.locator(".ds-opciones .ds-tarjeta").filter({ hasText: new RegExp("^" + d.it.aceptadas[0].replace(/[.*+?^${}()|[\]\\¿?¡!]/g, "\\$&") + "$") }).first().click();
        await tocar(".ds-confirmar"); anotar(hab.B, segundo ? 0.5 : 1);
      } else {
        while (await pagina.locator(".ds-panel-c .en-acciones button").count() && !(await pagina.locator(".ds-alt-c").count())) { await pagina.locator(".ds-panel-c .en-acciones button").first().click(); await espera(700); }
        await pagina.waitForSelector(".ds-alt-c .en-alt", { timeout: 15000 });
        if (segundo) {
          const mala = d.it.opciones.find((o) => !o.bueno).ref;
          await tocar(`.ds-alt-c .en-alt[data-id="${mala}"]`); await tocar(".ds-confirmar");
          await pagina.waitForSelector(".ds-alt-c .en-alt", { timeout: 20000 }); await espera(500);
        }
        await tocar(`.ds-alt-c .en-alt[data-id="${d.it.ref}"]`);
        if (!fotoA.c) { await captura("e3-aplicar"); fotoA.c = true; }
        await tocar(".ds-confirmar"); anotar(hab.C, segundo ? 0.5 : 1);
      }
      await pagina.waitForSelector(".ds-siguiente", { timeout: 25000 });
      await espera(400);
      await tocar(".ds-siguiente");
      await espera(1200);
    }
    if (r < 3) await boton(new RegExp("A jugar la ronda " + (r + 1)), 20000);
  }
  log("Etapa 3 terminada");
  await boton(/Saltar/, 20000);
  await boton(/Ver mis resultados/, 20000);
  await pagina.waitForSelector(".rf-nota-num");
  await espera(1500);
  await captura("resultados");
  const pantalla = await ev(() => ({ nota: document.querySelector(".rf-nota-num").textContent, pct: document.querySelector(".rf-nota-pct").textContent, sellos: DDH.estado.sellos, notaCalc: DDH.Puntaje.calcular(DDH.estado).nota }));

  // Nota esperada calculada aquí, con los puntajes anotados por la prueba
  const P = { interpretacion: 0.3, contexto: 0.3, completacion: 0.1, correccion: 0.1, aplicacion: 0.2 };
  let pct = 0;
  Object.keys(P).forEach((h) => { const l = esperado[h] || []; pct += P[h] * (100 * l.reduce((s, x) => s + x, 0) / l.length); });
  const nota = pct <= 60 ? 1 + 3 * pct / 60 : 4 + 3 * (pct - 60) / 40;
  const notaTxt = (Math.round(nota * 10 + 1e-9) / 10).toFixed(1).replace(".", ",");
  log("Logro esperado " + pct.toFixed(2) + " % → nota " + notaTxt + " · pantalla: " + pantalla.nota + " (" + pantalla.pct + ")");
  log("Sellos ganados: " + pantalla.sellos.join(", "));
  if (pantalla.nota !== notaTxt) errores.push("La nota de la pantalla (" + pantalla.nota + ") no coincide con la esperada (" + notaTxt + ")");

  // Envío del informe: solo se confirma tras la verificación del servidor
  await pagina.waitForSelector('.envio-panel[data-estado="confirmado"]', { timeout: 60000 });
  await captura("envio-confirmado");
  const envio = await ev(() => ({ texto: document.querySelector(".envio-panel").textContent, ls: JSON.stringify(localStorage), recibo: (document.querySelector(".envio-recibo") || {}).textContent }));
  const est = await (await fetch(SERVIDOR.replace(/\/macros.*/, "/__estado"))).json();
  const fila = est.filas.find((f) => f[12] === idPartida);
  log("Informe confirmado · recibo " + envio.recibo + " · fila en la planilla: " + (fila ? fila[1] + ", nota " + fila[10] : "NO"));
  if (!fila) errores.push("La partida no quedó registrada en la planilla");
  else {
    if (String(fila[10]).replace(".", ",") !== notaTxt.replace(/,0$/, "") && Number(fila[10]).toFixed(1).replace(".", ",") !== notaTxt) errores.push("Nota de la planilla " + fila[10] + " ≠ " + notaTxt);
    if (fila[15] !== envio.recibo) errores.push("El recibo de la pantalla no coincide con la planilla");
    const pdf = est.pdfs.find((a) => a.nombre.indexOf(idPartida) !== -1);
    if (!pdf || pdf.carpeta !== "Del dicho al hecho - Evaluaciones/1° Medio B" || !pdf.privado) errores.push("PDF ausente o en carpeta equivocada: " + JSON.stringify(pdf));
  }
  if (/Josefa|Navegador Prueba/.test(envio.ls)) errores.push("Quedaron nombres en el almacenamiento local después de confirmar");
  else log("Datos personales eliminados del almacenamiento local");

  // Nueva partida completamente diferente (vuelve al cupón: ahora en modo práctica)
  const previo = await ev(() => DDH.estado.plan.items);
  await boton(/Jugar otra partida/);
  await pagina.waitForSelector("#modo-practica");
  await pagina.check("#modo-practica");
  await pagina.getByRole("button", { name: /Listo, a la aventura/ }).click();
  await pagina.waitForSelector(".escena-indice", { timeout: 20000 });
  await espera(1500);
  if (await ev(() => DDH.estado.modo) !== "practica") errores.push("La segunda partida no quedó en modo práctica");
  const nuevo = await ev(() => ({ items: DDH.estado.plan.items, id: DDH.estado.id }));
  const repetidos = nuevo.items.filter((x) => previo.indexOf(x) !== -1).length;
  log("Nueva partida " + nuevo.id + ": " + repetidos + " desafíos repetidos respecto de la anterior");
  if (repetidos) errores.push("La nueva partida repite desafíos");

  console.log(errores.length ? "\n✗ Errores:\n" + errores.join("\n") : "\n✓ Partida completa sin errores");
  await navegador.close();
  process.exit(errores.length ? 1 : 0);
})().catch(async (e) => {
  console.error("✗ " + e.stack.split("\n").slice(0, 4).join("\n"));
  try { await global.paginaPrueba.screenshot({ path: (process.env.CAPTURAS || "/tmp") + "/falla.png" }); console.error("  escena: " + await global.paginaPrueba.evaluate(() => DDH.escenaActual() + " " + JSON.stringify({ e: DDH.estado.etapa, r: DDH.estado.ronda, v: DDH.estado.vidas }))); } catch (z) {}
  process.exit(1);
});
