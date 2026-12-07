/* =========================================================
   Pruebas del servidor (backend/Code.gs) con el emulador local.
   Uso:  node pruebas/pruebas-servidor.js [--informe carpeta]
   ========================================================= */
"use strict";
const fs = require("fs"), path = require("path");
const crearEntorno = require("./entorno");
const crearEmulador = require("./emulador-apps-script");

let ok = 0, mal = 0;
function prueba(nombre, fn) {
  try { fn(); ok++; console.log("  ✓ " + nombre); }
  catch (e) { mal++; console.log("  ✗ " + nombre + "\n      " + (e && e.stack ? e.stack.split("\n").slice(0, 3).join("\n      ") : e)); }
}
function igual(a, b, m) { if (a !== b) throw new Error((m || "") + " esperado " + JSON.stringify(b) + ", obtenido " + JSON.stringify(a)); }
function cierto(v, m) { if (!v) throw new Error(m || "condición falsa"); }

const env = crearEntorno({ extra: ["js/envio.js"] });
const DDH = env.DDH;
DDH.Recompensas = { album: () => ({ sellos: { poco: 1, clavo: 1 } }) };
DDH.config.version = "prueba";
const az = new DDH.Azar(20261205);

/* ---------- Simulación de una partida con resultados al azar ---------- */
function resultado(p) { const r = az.num(); return r < p[0] ? 1 : r < p[0] + p[1] ? 2 : r < p[0] + p[1] + p[2] ? 0 : "asistido"; }
function simular(perfil, jugador, extra) {
  perfil = perfil || [0.6, 0.2, 0.12];
  jugador = jugador || { nombres: "Ana María", apellidos: "Pérez Soto", curso: "1° Medio A" };
  const e = DDH.nuevaPartida(jugador, Object.assign({ modo: "evaluada", sesion: { codigo: "PRUEBA-LMB", verificada: true } }, extra || {}));
  e.tokenEnvio = require("crypto").randomBytes(16).toString("hex");
  const plan = e.plan, reg = { etapa1: { pares: {}, tiempoMs: 9 * 60000 }, etapa2: { situaciones: {}, tiempoMs: 11 * 60000 }, etapa3: { desafios: {}, tiempoMs: 14 * 60000, ayudas: { pista: 1, descarte: 1, herradura: 0 } } };
  plan.pares.forEach((ronda) => {
    const mesa = ronda.refranes.concat(ronda.senuelos);
    ronda.refranes.forEach((id) => {
      const otro = mesa.filter((x) => x !== id);
      const o = resultado(perfil);
      const r = { encontrado: true, errores: 0, asistido: false, intentos: [] };
      if (o === 1) r.intentos = [{ significado: id, ok: true }];
      else if (o === 2) { r.intentos = [{ significado: otro[0], ok: false }, { significado: id, ok: true }]; r.errores = 1; }
      else if (o === 0) { r.intentos = [{ significado: otro[0], ok: false }, { significado: otro[1], ok: false }]; r.errores = 2; }
      else { r.intentos = [{ significado: otro[0], ok: false }]; r.errores = 1; r.asistido = true; }
      reg.etapa1.pares[id] = r;
    });
  });
  plan.contexto.forEach((ronda) => ronda.items.forEach((it) => {
    const malas = it.alternativas.filter((x) => x !== it.refran), o = resultado(perfil);
    const r = { refran: it.refran, resuelta: true, asistido: false, acierto: o === "asistido" ? 0 : o, elecciones: [], errores: 0 };
    if (o === 1) r.elecciones = [it.refran];
    else if (o === 2) { r.elecciones = [malas[0], it.refran]; r.errores = 1; }
    else if (o === 0) { r.elecciones = [malas[0], malas[1]]; r.errores = 2; }
    else { r.elecciones = [malas[0]]; r.asistido = true; r.errores = 1; }
    reg.etapa2.situaciones[it.id] = r;
  }));
  plan.desafios.forEach((ronda) => ronda.forEach((pl) => {
    const c = env.datos.desafios[{ A: "completar", B: "corregir", C: "aplicar" }[pl.tipo]].find((x) => x.id === pl.id);
    let bien, malo;
    if (pl.tipo === "A") {
      if (pl.mec === "fragmento") { bien = c.final; malo = c.alternativas.finales[0]; }
      else if (pl.mec === "opciones") { bien = c.huecos[0]; malo = c.alternativas.palabras[0]; }
      else if (pl.mec === "ordenar") { bien = c.segmentos.join(" | "); malo = c.segmentos.slice().reverse().join(" | "); }
      else { bien = c.huecos.join(" | "); malo = [c.alternativas.palabras[0]].concat(c.huecos.slice(1)).join(" | "); }
    } else if (pl.tipo === "B") {
      bien = { fragmento: c.mal, texto: c.frase[c.mal], reemplazo: c.aceptadas[0] };
      const otraOp = c.alternativas.find((x) => c.aceptadas.indexOf(x) === -1);
      malo = { fragmento: c.mal, texto: c.frase[c.mal], reemplazo: otraOp };
    } else { bien = c.respuesta; malo = c.alternativas.find((x) => !x.correcta).refran; }
    const o = resultado(perfil);
    const r = { refran: pl.refran, tipo: pl.tipo, mecanica: pl.mec || null, resuelto: true, asistido: false, acierto: o === "asistido" ? 0 : o, respuestas: [], errores: 0 };
    if (o === 1) r.respuestas = [bien];
    else if (o === 2) { r.respuestas = [malo, bien]; r.errores = 1; }
    else if (o === 0) { r.respuestas = [malo, malo]; r.errores = 2; }
    else { r.respuestas = [malo]; r.asistido = true; r.errores = 1; }
    reg.etapa3.desafios[pl.id] = r;
  }));
  e.registro = reg;
  e.terminada = true;
  e.inicio = new Date(Date.now() - 45 * 60000).toISOString();
  e.fin = new Date().toISOString();
  e.monedasGanadas = 300; e.monedas = 120; e.rachaMax = 5; e.sellos = ["poco"];
  return e;
}

const emu = crearEmulador({ raiz: env.RAIZ });
function post(p) { return JSON.parse(emu.post(p).texto); }
function get(q) { return emu.get(q); }
function jsonp(q) { const r = get(Object.assign({ callback: "cb" }, q)); const m = r.texto.match(/^cb\((.*)\);$/s); if (!m) throw new Error("JSONP inválido: " + r.texto.slice(0, 80)); return JSON.parse(m[1]); }

console.log("\nServidor · configuración");
prueba("configurar crea carpeta, planilla, hojas, sesión de prueba y clave secreta", () => {
  const txt = emu.ejecutar("configurar");
  cierto(/Banco de respuestas leído/.test(txt), txt);
  emu.ctx.CONFIG.ENVIOS_POR_MINUTO = 100000;   // muchas pruebas seguidas (el límite se prueba aparte)
  cierto(emu.props.SECRETO && emu.props.SECRETO.length > 40, "sin secreto");
  const ss = emu.planilla();
  igual(ss.getSheets().map((h) => h.getName()).join(","), "Evaluaciones,Sesiones,Bitácora");
  const enc = emu.hojaEvaluaciones()[0];
  ["Fecha", "Estudiante", "Curso", "N° de intento", "Nota interpretación", "Nota comprensión contextual", "Nota completación", "Nota corrección", "Nota aplicación", "% de logro general", "Nota final", "Tiempo empleado", "ID de partida", "Estado del informe", "Enlace al PDF"].forEach((h, i) => igual(enc[i], h, "columna " + (i + 1)));
  igual(emu.hojaSesiones()._filas[1][0], "PRUEBA-LMB");
  cierto(emu.registroLlamadas.urlFetch.some((u) => /banco-desafios\.json/.test(u)), "no leyó el banco desde la URL del juego");
});
prueba("configurar dos veces no duplica la planilla ni la carpeta", () => {
  const n1 = Object.keys(emu.planillas).length, c1 = Object.keys(emu.carpetas).length;
  emu.ejecutar("configurar");
  igual(Object.keys(emu.planillas).length, n1); igual(Object.keys(emu.carpetas).length, c1);
});
prueba("GET sin acción responde estado del servicio", () => { const r = JSON.parse(get({}).texto); igual(r.ok, true); cierto(/servidor de evaluaciones/.test(r.servicio)); });

console.log("\nServidor · sesiones de evaluación");
prueba("código activo es válido (JSONP)", () => { const r = jsonp({ accion: "sesion", codigo: "PRUEBA-LMB", curso: "1° Medio A" }); igual(r.valida, true); });
prueba("código inexistente no es válido", () => igual(jsonp({ accion: "sesion", codigo: "NOEXISTE" }).valida, false));
prueba("código desactivado (NO) no es válido", () => { emu.hojaSesiones().appendRow(["CERRADA", "", "NO", "", "", ""]); igual(jsonp({ accion: "sesion", codigo: "CERRADA" }).valida, false); });
prueba("código restringido a otro curso no es válido", () => { emu.hojaSesiones().appendRow(["SOLO-1B", "1° Medio B", "SÍ", "", "", ""]); const r = jsonp({ accion: "sesion", codigo: "SOLO-1B", curso: "1° Medio A" }); igual(r.valida, false); cierto(/1° Medio B/.test(r.mensaje)); });
prueba("código fuera de su horario (Hasta) no es válido", () => { emu.hojaSesiones().appendRow(["AYER", "", "SÍ", new Date(Date.now() - 2 * 864e5), new Date(Date.now() - 864e5), ""]); igual(jsonp({ accion: "sesion", codigo: "AYER" }).valida, false); });
prueba("el callback JSONP se valida (no permite inyectar código)", () => { const r = get({ accion: "sesion", codigo: "X", callback: "alert(1)//" }); cierto(r.tipo === "application/json", "aceptó un callback peligroso"); });

console.log("\nServidor · recálculo de notas (40 partidas simuladas)");
const enviadas = [];
prueba("la nota del servidor coincide con la del juego en 40 partidas con resultados variados", () => {
  const perfiles = [[1, 0, 0], [0, 0, 1], [0.6, 0.2, 0.12], [0.3, 0.3, 0.3], [0.8, 0.1, 0.05], [0, 1, 0]];
  for (let i = 0; i < 40; i++) {
    const e = simular(perfiles[i % perfiles.length], { nombres: "Estudiante", apellidos: "Número " + "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[i % 26] + "ñandú", curso: "1° Medio " + "ABCDEF"[i % 6] });
    const p = DDH.Envio.construirPayload(e);
    const cli = DDH.Puntaje.calcular(e);
    const r = post(p);
    if (!r.ok) throw new Error("partida " + i + " rechazada: " + r.error);
    igual(r.notaOficial, cli.nota, "partida " + i + " nota final");
    const fila = emu.hojaEvaluaciones().find((f) => f[12] === p.idPartida);
    cli.habilidades.forEach((h, k) => igual(fila[4 + k], h.nota, "partida " + i + " " + h.clave));
    igual(Math.round(fila[9] * 10), Math.round(cli.porcentaje * 10), "partida " + i + " % logro");
    enviadas.push({ e, p, r });
  }
  igual(enviadas.filter((x) => x.r.notaOficial === 7).length > 0, true, "ninguna con 7,0");
  igual(enviadas.filter((x) => x.r.notaOficial === 1).length > 0, true, "ninguna con 1,0");
});
prueba("perfil perfecto da 7,0 y perfil sin aciertos da 1,0", () => {
  igual(post(DDH.Envio.construirPayload(simular([1, 0, 0]))).notaOficial, 7);
  igual(post(DDH.Envio.construirPayload(simular([0, 0, 1]))).notaOficial, 1);
});
prueba("todo al segundo intento: 50 % → nota 3,5", () => igual(post(DDH.Envio.construirPayload(simular([0, 1, 0]))).notaOficial, 3.5));

console.log("\nServidor · registro, PDF y Drive");
prueba("cada envío crea un PDF privado en la subcarpeta del curso", () => {
  const x = enviadas[0];
  const fila = emu.hojaEvaluaciones().find((f) => f[12] === x.p.idPartida);
  const a = emu.archivos[fila[19]];
  cierto(a, "no existe el archivo");
  igual(a._tipo, "application/pdf");
  igual(emu.rutaCarpeta(a._padre), "Del dicho al hecho - Evaluaciones/" + x.p.jugador.curso);
  igual(a.getSharingAccess(), "PRIVADO");
  cierto(a._nombre.indexOf(x.p.jugador.nombres) !== -1 && a._nombre.indexOf(x.p.idPartida) !== -1 && /\d{4}-\d{2}-\d{2}/.test(a._nombre), "nombre: " + a._nombre);
  cierto(/^=HYPERLINK\("https:\/\/drive\.google\.com\/file\/d\//.test(fila[14]), "sin enlace");
  igual(fila[13], "Generado");
});
prueba("la planilla conserva todo el historial (una fila por partida)", () => {
  const ids = emu.hojaEvaluaciones().slice(1).map((f) => f[12]);
  igual(new Set(ids).size, ids.length, "ids repetidos");
  cierto(ids.length >= 43, "filas " + ids.length);
});
prueba("el número de intento aumenta para el mismo estudiante; el PDF anterior no se sobrescribe", () => {
  const j = { nombres: "Benjamín", apellidos: "Rojas Muñoz", curso: "1° Medio C" };
  const r1 = post(DDH.Envio.construirPayload(simular(null, j)));
  const r2 = post(DDH.Envio.construirPayload(simular(null, { nombres: "benjamin", apellidos: "ROJAS MUÑOZ", curso: "1° Medio C" })));
  igual(r1.intento, 1); igual(r2.intento, 2);
  const pdfs = emu.pdfs().filter((a) => /Rojas/i.test(a._nombre));
  igual(pdfs.length, 2);
  cierto(pdfs[0]._id !== pdfs[1]._id);
});
prueba("el informe contiene identificación, tabla de habilidades, análisis, logros y anexo", () => {
  const x = enviadas[2];
  const fila = emu.hojaEvaluaciones().find((f) => f[12] === x.p.idPartida);
  const html = emu.archivos[fila[19]]._html;
  ["LICEO MANUEL BULNES", "Departamento de Lengua y Literatura", "Profesor Víctor Castro", "INFORME INDIVIDUAL DE DESEMPEÑO", "Videojuego educativo", "Del dicho al hecho",
    "Identificación", "Ana María|Estudiante", x.p.idPartida, "Resultados académicos", "Interpretación del lenguaje figurado", "Comprensión contextual", "Completación de refranes",
    "Corrección de refranes", "Aplicación de refranes", "Análisis pedagógico", "Fortalezas", "refuerzo", "Refranes con dificultades", "Recomendaciones",
    "Logros recreativos", "Monedas obtenidas", "Comodines", "Anexo", "data:image/png;base64,"].forEach((t) => cierto(new RegExp(t).test(html), "falta «" + t + "»"));
  const filas = (html.match(/<tr><td style="text-align:center">\d+<\/td>/g) || []).length;
  igual(filas, 30, "filas del anexo");
});
prueba("el análisis solo menciona refranes que el estudiante falló", () => {
  const x = enviadas.find((y) => y.r.notaOficial < 7 && y.r.notaOficial > 1);
  const fila = emu.hojaEvaluaciones().find((f) => f[12] === x.p.idPartida);
  const html = emu.archivos[fila[19]]._html;
  const cli = DDH.Puntaje.calcular(x.e);
  const fallados = new Set(cli.detalle.filter((d) => d.puntaje < 1).map((d) => DDH.refranPorId(d.refran || d.id).texto));
  const bloque = html.split("Refranes con dificultades")[1].split("Recomendaciones")[0];
  const citados = (bloque.match(/<td>«([^»]+)»<\/td>/g) || []).map((s) => s.replace(/<td>«|»<\/td>/g, "").replace(/&#39;/g, "'").replace(/&quot;/g, '"'));
  igual(citados.length, fallados.size, "cantidad de refranes difíciles");
  citados.forEach((c) => cierto(fallados.has(c), "citó un refrán no fallado: " + c));
});

console.log("\nServidor · duplicados y verificación");
prueba("reenviar la misma partida no duplica la fila ni el PDF", () => {
  const x = enviadas[3];
  const filas = emu.hojaEvaluaciones().length, pdfs = emu.pdfs().length;
  const r = post(x.p);
  igual(r.ok, true); igual(r.estado, "duplicado"); igual(r.recibo, x.r.recibo);
  igual(emu.hojaEvaluaciones().length, filas); igual(emu.pdfs().length, pdfs);
});
prueba("un ID ya usado con otro token se rechaza", () => {
  const p = JSON.parse(JSON.stringify(enviadas[4].p)); p.token = "ab".repeat(16);
  const r = post(p); igual(r.ok, false); igual(r.codigo, "ID_USADO");
});
prueba("verificar: registrado con el token correcto, mismo recibo que el POST", () => {
  const x = enviadas[5]; const v = jsonp({ accion: "verificar", id: x.p.idPartida, token: x.p.token });
  igual(v.estado, "registrado"); igual(v.recibo, x.r.recibo); igual(v.notaOficial, x.r.notaOficial);
});
prueba("verificar: token equivocado no revela datos", () => {
  const x = enviadas[5]; const v = jsonp({ accion: "verificar", id: x.p.idPartida, token: "cd".repeat(16) });
  igual(v.ok, false); igual(v.recibo, undefined); igual(v.notaOficial, undefined);
});
prueba("verificar: partida desconocida → no_encontrado", () => igual(jsonp({ accion: "verificar", id: "DDH-20261205-1200-ZZZZ", token: "ab".repeat(16) }).estado, "no_encontrado"));
prueba("verificar: si el PDF fue eliminado de Drive, no se confirma", () => {
  const x = enviadas[6]; const fila = emu.hojaEvaluaciones().find((f) => f[12] === x.p.idPartida);
  emu.archivos[fila[19]].setTrashed(true);
  igual(jsonp({ accion: "verificar", id: x.p.idPartida, token: x.p.token }).estado, "sin_archivo");
  emu.archivos[fila[19]].setTrashed(false);
});
prueba("el recibo depende de la clave secreta del servidor (HMAC)", () => {
  const x = enviadas[7];
  const otro = crearEmulador({ raiz: env.RAIZ });
  otro.ejecutar("configurar");
  const r = JSON.parse(otro.post(x.p).texto);
  cierto(r.recibo && r.recibo !== x.r.recibo, "mismo recibo con otra clave");
  cierto(/^R-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(r.recibo), r.recibo);
});

console.log("\nServidor · manipulación y datos inválidos");
prueba("una nota falsa informada por el juego se ignora y queda observada", () => {
  const e = simular([0.2, 0.2, 0.4]); const p = DDH.Envio.construirPayload(e);
  p.resultadoCliente.nota = 7; p.resultadoCliente.habilidades.forEach((h) => { h.nota = 7; });
  const r = post(p); igual(r.notaOficial, DDH.Puntaje.calcular(e).nota); igual(r.observado, true);
  const fila = emu.hojaEvaluaciones().find((f) => f[12] === p.idPartida);
  cierto(/Nota recalculada/.test(fila[17]) && /revisar/.test(fila[13]), fila[17]);
});
prueba("marcar «acierto» sin la respuesta correcta no sube la nota", () => {
  const e = simular([0, 0, 1]); const p = DDH.Envio.construirPayload(e);
  Object.values(p.respuestas.desafios).forEach((d) => { d.acierto = 1; }); Object.values(p.respuestas.contexto).forEach((d) => { d.acierto = 1; });
  Object.values(p.respuestas.pares).forEach((d) => { d.errores = 0; d.intentos.forEach((x) => { x.ok = true; }); });
  igual(post(p).notaOficial, 1);
});
prueba("respuestas inventadas (fuera de las opciones del desafío) valen 0 y quedan observadas", () => {
  const e = simular([1, 0, 0]); const p = DDH.Envio.construirPayload(e);
  const k = Object.keys(p.respuestas.desafios).find((id) => p.respuestas.desafios[id].tipo === "C");
  p.respuestas.desafios[k].respuestas = ["R999"];
  const r = post(p); cierto(r.notaOficial < 7); igual(r.observado, true);
});
prueba("un plan con un desafío que no existe en el banco se rechaza", () => {
  const p = DDH.Envio.construirPayload(simular()); p.plan.desafios[0][0].id = "A999"; const r = post(p); igual(r.ok, false); igual(r.codigo, "PLAN");
});
prueba("un plan con desafíos fáciles en lugar de difíciles se rechaza", () => {
  const p = DDH.Envio.construirPayload(simular()); const facil = p.plan.contexto[0].items[0]; p.plan.contexto[2].items[0] = facil; const r = post(p); igual(r.ok, false); igual(r.codigo, "PLAN");
});
prueba("un plan con menos desafíos se rechaza", () => { const p = DDH.Envio.construirPayload(simular()); p.plan.desafios[2].pop(); igual(post(p).codigo, "PLAN"); });
prueba("alternativas cambiadas en una historieta se rechazan", () => { const p = DDH.Envio.construirPayload(simular()); p.plan.contexto[1].items[0].alternativas[1] = "R001"; igual(post(p).ok, false); });
prueba("partida de práctica no genera informe", () => { const e = simular(); e.modo = "practica"; const p = DDH.Envio.construirPayload(e); const n = emu.pdfs().length; const r = post(p); igual(r.codigo, "PRACTICA"); igual(emu.pdfs().length, n); });
prueba("sin código de sesión o con sesión inactiva se rechaza", () => {
  const p = DDH.Envio.construirPayload(simular()); p.sesion = ""; igual(post(p).codigo, "SESION");
  const q = DDH.Envio.construirPayload(simular()); q.sesion = "CERRADA"; igual(post(q).codigo, "SESION");
});
prueba("una partida que empezó dentro del horario se acepta aunque se envíe después del cierre", () => {
  emu.hojaSesiones().appendRow(["CLASE-AYER", "", "SÍ", new Date(Date.now() - 3 * 3600e3), new Date(Date.now() - 1800e3), ""]);
  const e = simular(); e.inicio = new Date(Date.now() - 2 * 3600e3).toISOString(); e.fin = new Date(Date.now() - 3600e3).toISOString();
  const p = DDH.Envio.construirPayload(e); p.sesion = "CLASE-AYER"; igual(post(p).ok, true);
  const e2 = simular(); e2.inicio = new Date(Date.now() - 10 * 60000).toISOString(); const p2 = DDH.Envio.construirPayload(e2); p2.sesion = "CLASE-AYER"; igual(post(p2).codigo, "SESION");
});
prueba("nombres con caracteres no permitidos, curso inexistente o ID mal formado se rechazan", () => {
  let p = DDH.Envio.construirPayload(simular()); p.jugador.nombres = "<script>"; igual(post(p).codigo, "JUGADOR");
  p = DDH.Envio.construirPayload(simular()); p.jugador.curso = "4° Medio Z"; igual(post(p).codigo, "CURSO");
  p = DDH.Envio.construirPayload(simular()); p.idPartida = "X-1"; igual(post(p).codigo, "ID");
});
prueba("JSON ilegible se rechaza sin error interno", () => { const r = JSON.parse(emu.post("{no es json").texto); igual(r.ok, false); igual(r.reintentar, false); });
prueba("tiempo activo muy breve queda «para revisar»", () => { const e = simular([1, 0, 0]); e.registro.etapa1.tiempoMs = 60000; e.registro.etapa2.tiempoMs = 60000; e.registro.etapa3.tiempoMs = 60000; const r = post(DDH.Envio.construirPayload(e)); igual(r.observado, true); });

console.log("\nServidor · fallas y reintentos");
prueba("un informe que se está generando no se procesa dos veces a la vez", () => {
  const p = DDH.Envio.construirPayload(simular());
  const r1 = post(p); igual(r1.ok, true);
  const h = emu.hojaEvaluaciones(); const f = h.find((x) => x[12] === p.idPartida);
  f[13] = "Procesando"; f[22] = new Date();
  const r2 = post(p); igual(r2.codigo, "EN_PROCESO"); igual(r2.reintentar, true);
  f[22] = new Date(Date.now() - 5 * 60000);
  const r3 = post(p); igual(r3.ok, true); igual(r3.estado, "registrado");
  igual(emu.hojaEvaluaciones().filter((x) => x[12] === p.idPartida).length, 1);
});
prueba("configurar usa la planilla creada a mano dentro de la carpeta (no crea otra)", () => {
  const nuevo = crearEmulador({ raiz: env.RAIZ });
  const carpeta = nuevo.ctx.DriveApp.createFolder("Del dicho al hecho - Evaluaciones");
  const hecha = nuevo.crearPlanillaEn("Del dicho al hecho - Registro de evaluaciones", carpeta.getId());
  nuevo.ejecutar("configurar");
  igual(nuevo.props.ID_PLANILLA, hecha.getId()); igual(Object.keys(nuevo.planillas).length, 1);
});
prueba("configurar avisa (sin fallar) si el juego aún no está publicado", () => {
  const nuevo = crearEmulador({ raiz: env.RAIZ, sinJuego: true });
  const txt = nuevo.ejecutar("configurar"); cierto(/Aún no se pudo leer el banco/.test(txt), txt);
});
prueba("si falla el PDF: responde «reintentar», no confirma, y el reintento usa la misma fila", () => {
  const fallon = crearEmulador({ raiz: env.RAIZ, fallarPdf: true });
  fallon.ejecutar("configurar");
  const p = DDH.Envio.construirPayload(simular());
  const r = JSON.parse(fallon.post(p).texto); igual(r.ok, false); igual(r.reintentar, true);
  const v = (() => { const t = fallon.get({ accion: "verificar", id: p.idPartida, token: p.token, callback: "cb" }).texto; return JSON.parse(t.slice(3, -2)); })();
  igual(v.estado, "con_error");
  fallon.opciones.fallarPdf = false;
  const r2 = JSON.parse(fallon.post(p).texto); igual(r2.ok, true); igual(r2.estado, "registrado");
  igual(fallon.hojaEvaluaciones().length, 2, "filas");
});
prueba("servidor ocupado (bloqueo) pide reintentar sin registrar", () => {
  const oc = crearEmulador({ raiz: env.RAIZ, bloqueoOcupado: true }); oc.ejecutar("configurar");
  const r = JSON.parse(oc.post(DDH.Envio.construirPayload(simular())).texto); igual(r.reintentar, true); igual(oc.hojaEvaluaciones().length, 1);
});
prueba("límite de envíos por minuto", () => {
  const lim = crearEmulador({ raiz: env.RAIZ }); lim.ejecutar("configurar"); lim.ctx.CONFIG.ENVIOS_POR_MINUTO = 2;
  const rs = [1, 2, 3].map(() => JSON.parse(lim.post(DDH.Envio.construirPayload(simular())).texto));
  igual(rs[2].codigo, "FRECUENCIA"); igual(rs[2].reintentar, true);
});
prueba("generarInformeDePrueba crea un PDF marcado como PRUEBA", () => {
  const r = emu.ejecutar("generarInformeDePrueba"); igual(r.ok, true);
  const a = emu.pdfs().find((x) => /^PRUEBA - /.test(x._nombre)); cierto(a, "sin PDF de prueba");
  cierto(/DOCUMENTO DE PRUEBA/.test(a._html));
});

/* Guarda informes de muestra (HTML) para imprimirlos como PDF con Chrome */
const salida = process.argv.indexOf("--informe") !== -1 ? process.argv[process.argv.indexOf("--informe") + 1] : null;
if (salida) {
  fs.mkdirSync(salida, { recursive: true });
  const media = enviadas.find((y) => y.r.notaOficial > 3 && y.r.notaOficial < 6) || enviadas[2];
  const fila = emu.hojaEvaluaciones().find((f) => f[12] === media.p.idPartida);
  fs.writeFileSync(path.join(salida, "informe-muestra.html"), emu.archivos[fila[19]]._html);
  fs.writeFileSync(path.join(salida, "planilla-muestra.json"), JSON.stringify(emu.hojaEvaluaciones().slice(0, 8), null, 1));
  console.log("\nInforme de muestra guardado en " + salida);
}
console.log("\nResultado: " + ok + " pruebas correctas, " + mal + " con fallas.");
process.exit(mal ? 1 : 0);
