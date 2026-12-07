/* Pruebas automáticas de «Del dicho al hecho» (Fase 5).
   Uso:  node pruebas/pruebas.js
   Revisa: sistema de calificaciones, aleatoriedad del plan de partida,
   bancos de contenidos y sorteo de personajes.                         */
"use strict";
const crearEntorno = require("./entorno.js");
const { DDH, datos } = crearEntorno();
let ok = 0, fallas = 0;
function prueba(nombre, fn) {
  try { fn(); ok++; console.log("  ✓ " + nombre); }
  catch (e) { fallas++; console.log("  ✗ " + nombre + "\n      " + e.message); }
}
function igual(a, b, msg) { if (a !== b) throw new Error((msg || "") + " esperado " + JSON.stringify(b) + ", obtenido " + JSON.stringify(a)); }
function cerca(a, b, msg) { if (Math.abs(a - b) > 1e-9) throw new Error((msg || "") + " esperado " + b + ", obtenido " + a); }
function verdadero(c, msg) { if (!c) throw new Error(msg || "condición falsa"); }

const P = DDH.Puntaje;
const banco = DDH.Plan.bancoActual();

/* =======================================================
   1. CALIFICACIONES
   ======================================================= */
console.log("\n1. Sistema de calificaciones");
prueba("Fórmula: 0 % = 1,0 · 60 % = 4,0 · 100 % = 7,0", () => { cerca(P.nota(0), 1); cerca(P.nota(60), 4); cerca(P.nota(100), 7); });
prueba("Tramo bajo: 30 % = 2,5 · 45 % = 3,25", () => { cerca(P.nota(30), 2.5); cerca(P.nota(45), 3.25); });
prueba("Tramo alto: 70 % = 4,75 · 80 % = 5,5 · 90 % = 6,25", () => { cerca(P.nota(70), 4.75); cerca(P.nota(80), 5.5); cerca(P.nota(90), 6.25); });
prueba("Redondeo solo de la nota, a un decimal (4,75 → 4,8; 3,25 → 3,3; 6,25 → 6,3)", () => {
  igual(P.redondear(P.nota(70)), 4.8); igual(P.redondear(P.nota(45)), 3.3); igual(P.redondear(P.nota(90)), 6.3); igual(P.formatoNota(4), "4,0");
});
prueba("Continuidad en el 60 % (59,99 % → 4,0 redondeado; 60,01 % → 4,0)", () => { igual(P.redondear(P.nota(59.99)), 4); igual(P.redondear(P.nota(60.01)), 4); });
prueba("Puntaje por desafío: 1.er intento 100 %, 2.º 50 %, sin acierto 0 %", () => { igual(P.puntajeDesafio(1), 1); igual(P.puntajeDesafio(2), 0.5); igual(P.puntajeDesafio(0), 0); });
prueba("Resolución asistida (Refranero) = 0 % aunque se registre acierto", () => { igual(P.puntajeDesafio(1, true), 0); igual(P.puntajePareja({ encontrado: true, errores: 0, asistido: true }), 0); });
prueba("Pareja: conserva sus dos primeros intentos (3.er intento o más = 0 %)", () => {
  igual(P.puntajePareja({ encontrado: true, errores: 0 }), 1);
  igual(P.puntajePareja({ encontrado: true, errores: 1 }), 0.5);
  igual(P.puntajePareja({ encontrado: true, errores: 2 }), 0);
  igual(P.puntajePareja({ encontrado: true, errores: 5 }), 0);
  igual(P.puntajePareja({ encontrado: false, errores: 0 }), 0);
});

/* Registro simulado a partir de un plan: f(habilidad, índice) → {acierto, asistido} */
function simular(plan, f) {
  const reg = { etapa1: { pares: {} }, etapa2: { situaciones: {} }, etapa3: { desafios: {} } };
  const h = DDH.Plan.itemsPorHabilidad(plan);
  h.interpretacion.forEach((id, i) => { const r = f("interpretacion", i); reg.etapa1.pares[id] = { id, encontrado: true, errores: r.acierto === 1 ? 0 : r.acierto === 2 ? 1 : 2, asistido: !!r.asistido }; });
  h.contexto.forEach((id, i) => { const r = f("contexto", i); reg.etapa2.situaciones[id] = { id, resuelta: true, acierto: r.acierto, asistido: !!r.asistido, errores: r.acierto === 1 ? 0 : r.acierto === 2 ? 1 : 2 }; });
  ["completacion", "correccion", "aplicacion"].forEach((k) => h[k].forEach((id, i) => { const r = f(k, i); reg.etapa3.desafios[id] = { id, resuelto: true, acierto: r.acierto, asistido: !!r.asistido, errores: r.acierto === 1 ? 0 : r.acierto === 2 ? 1 : 2 }; }));
  return reg;
}
const planBase = DDH.Plan.crear(banco, 12345, null);
prueba("Todo al primer intento → 100 % y nota 7,0 en cada habilidad", () => {
  const r = P.calcular({ plan: planBase, registro: simular(planBase, () => ({ acierto: 1 })) });
  cerca(r.porcentaje, 100); igual(r.nota, 7); r.habilidades.forEach((h) => igual(h.nota, 7, h.clave));
  igual(r.aciertos, 30); igual(r.totalItems, 30);
});
prueba("Todo al segundo intento → 50 % y nota 3,5", () => {
  const r = P.calcular({ plan: planBase, registro: simular(planBase, () => ({ acierto: 2 })) });
  cerca(r.porcentaje, 50); igual(r.nota, 3.5);
});
prueba("Nada acertado o todo con el Refranero → 0 % y nota 1,0", () => {
  igual(P.calcular({ plan: planBase, registro: simular(planBase, () => ({ acierto: 0 })) }).nota, 1);
  igual(P.calcular({ plan: planBase, registro: simular(planBase, () => ({ acierto: 1, asistido: true })) }).nota, 1);
});
prueba("Partida sin responder → 1,0 (los pendientes valen 0)", () => { const r = P.calcular({ plan: planBase, registro: {} }); igual(r.nota, 1); igual(r.pendientes, 30); });
prueba("Ponderaciones 30/30/10/10/20: solo interpretación perfecta → 30 % → 2,5", () => {
  const r = P.calcular({ plan: planBase, registro: simular(planBase, (k) => ({ acierto: k === "interpretacion" ? 1 : 0 })) });
  cerca(r.porcentaje, 30); igual(r.nota, 2.5);
  const r2 = P.calcular({ plan: planBase, registro: simular(planBase, (k) => ({ acierto: k === "aplicacion" ? 1 : 0 })) });
  cerca(r2.porcentaje, 20);
  const r3 = P.calcular({ plan: planBase, registro: simular(planBase, (k) => ({ acierto: k === "completacion" || k === "correccion" ? 1 : 0 })) });
  cerca(r3.porcentaje, 20);
});
prueba("Caso mixto calculado a mano (nota por habilidad y final)", () => {
  // interpretación: 6 de 8 al 1.º, 2 al 2.º → 7/8 = 87,5 % ; contexto: 4 al 1.º, 4 errores → 50 %
  // completación: 3 al 1.º, 1 al 2.º → 87,5 % ; corrección: 2 al 1.º, 2 sin acierto → 50 % ; aplicación: 6 al 2.º → 50 %
  const r = P.calcular({ plan: planBase, registro: simular(planBase, (k, i) => ({ acierto:
    k === "interpretacion" ? (i < 6 ? 1 : 2) : k === "contexto" ? (i < 4 ? 1 : 0) : k === "completacion" ? (i < 3 ? 1 : 2) : k === "correccion" ? (i < 2 ? 1 : 0) : 2 })) });
  const h = {}; r.habilidades.forEach((x) => (h[x.clave] = x));
  cerca(h.interpretacion.porcentaje, 87.5); igual(h.interpretacion.nota, 6.1);   // 4 + 3·27,5/40 = 6,0625
  cerca(h.contexto.porcentaje, 50); igual(h.contexto.nota, 3.5);
  cerca(h.completacion.porcentaje, 87.5); cerca(h.correccion.porcentaje, 50); cerca(h.aplicacion.porcentaje, 50);
  // final = 0,3·87,5 + 0,3·50 + 0,1·87,5 + 0,1·50 + 0,2·50 = 65 % → 4 + 3·5/40 = 4,375 → 4,4
  cerca(r.porcentaje, 65); igual(r.nota, 4.4);
});
prueba("Nota por habilidad 87,5 % = 6,1 (4 + 3·27,5/40 = 6,0625)", () => { igual(P.redondear(P.nota(87.5)), 6.1); });
prueba("Monedas, vidas, tiempo, sellos y ayudas recreativas no cambian la nota", () => {
  const reg = simular(planBase, (k, i) => ({ acierto: i % 3 === 0 ? 2 : 1 }));
  const a = P.calcular({ plan: planBase, registro: reg, monedas: 0, vidas: 3 }).nota;
  const reg2 = JSON.parse(JSON.stringify(reg));
  reg2.etapa1.tiempoMs = 999999; reg2.etapa1.ayudas = { pista: 9, descarte: 9, herradura: 9 };
  Object.values(reg2.etapa3.desafios).forEach((d) => { d.ayudas = 5; d.tiempoMs = 123456; });
  const b = P.calcular({ plan: planBase, registro: reg2, monedas: 9999, vidas: 0, sellos: ["clavo", "maestro"], copihuesPerdidos: 12, recuperaciones: 4 }).nota;
  igual(a, b);
});

/* =======================================================
   2. ALEATORIEDAD Y PLAN DE PARTIDA
   ======================================================= */
console.log("\n2. Aleatoriedad, plan y anti-repetición");
const refIdx = {}; banco.refranes.forEach((r) => (refIdx[r.id] = r));
const porId = (l, id) => l.find((x) => x.id === id);
function revisarPlan(p) {
  igual(p.items.length, 30, "ítems"); igual(p.refranes.length, 30, "refranes");
  igual(new Set(p.items).size, 30, "ítems repetidos"); igual(new Set(p.refranes).size, 30, "refranes repetidos");
  [3, 3, 2].forEach((n, r) => { igual(p.pares[r].refranes.length, n); igual(p.pares[r].senuelos.length, 2); igual(p.contexto[r].items.length, n); });
  const M = [{ A: 2, B: 1, C: 2 }, { A: 1, B: 2, C: 2 }, { A: 1, B: 1, C: 2 }];
  p.desafios.forEach((ronda, r) => {
    ["A", "B", "C"].forEach((t) => igual(ronda.filter((x) => x.tipo === t).length, M[r][t], "ronda " + (r + 1) + " tipo " + t));
    ronda.forEach((x) => igual(porId(banco[{ A: "completar", B: "corregir", C: "aplicar" }[x.tipo]], x.id).dificultad, r + 1, "dificultad " + x.id));
  });
  p.pares.forEach((pr, r) => {
    pr.refranes.forEach((id) => igual(refIdx[id].dificultad, r + 1));
    const mesa = pr.refranes.concat(pr.senuelos).map((id) => refIdx[id]);
    for (let i = 0; i < mesa.length; i++) for (let j = i + 1; j < mesa.length; j++) verdadero(DDH.Plan.compatibles(mesa[i], mesa[j]), "mesa con sentidos cercanos: " + mesa[i].id + " " + mesa[j].id);
    pr.senuelos.forEach((id) => verdadero(p.refranes.indexOf(id) === -1, "señuelo usado como respuesta: " + id));
  });
  p.contexto.forEach((c, r) => c.items.forEach((x) => {
    igual(porId(banco.situaciones, x.id).dificultad, r + 1);
    igual(x.alternativas.length, 4); verdadero(x.alternativas.indexOf(x.refran) !== -1, "falta la correcta");
    igual(new Set(x.alternativas).size, 4, "alternativas repetidas");
  }));
  const mecs = []; p.desafios.forEach((r) => r.forEach((x) => { if (x.tipo === "A") mecs.push(x.mec); }));
  igual(new Set(mecs).size, 4, "mecánicas de completar distintas");
}
prueba("500 partidas al azar: 30 desafíos, sin repetir ítems ni refranes, matriz de dificultad idéntica", () => {
  for (let i = 0; i < 500; i++) revisarPlan(DDH.Plan.crear(banco, (Math.random() * 4294967296) >>> 0, null));
});
let cadena = [], previo = null, relajadas = 0;
prueba("200 partidas seguidas: ninguna repite ítems ni refranes de la partida inmediatamente anterior", () => {
  for (let i = 0; i < 200; i++) {
    const p = DDH.Plan.crear(banco, (i * 2654435761) >>> 0, previo);
    revisarPlan(p);
    if (previo) {
      if (p.relajado > 0) relajadas++;
      p.items.forEach((id) => verdadero(previo.items.indexOf(id) === -1, "repite ítem " + id));
      p.refranes.forEach((id) => verdadero(previo.refranes.indexOf(id) === -1, "repite refrán " + id));
    }
    cadena.push(p); previo = { items: p.items, refranes: p.refranes };
  }
  igual(relajadas, 0, "partidas que debieron relajar la anti-repetición");
});
prueba("Misma semilla → misma partida (reproducible para retomar); semillas distintas → partidas distintas", () => {
  const a = DDH.Plan.crear(banco, 777, null), b = DDH.Plan.crear(banco, 777, null), c = DDH.Plan.crear(banco, 778, null);
  igual(JSON.stringify(a), JSON.stringify(b));
  verdadero(JSON.stringify(a) !== JSON.stringify(c));
});
prueba("Cobertura: en 200 partidas se usan todos los refranes y casi todo el banco", () => {
  const usoR = {}, usoI = {};
  cadena.forEach((p) => { p.refranes.forEach((id) => (usoR[id] = (usoR[id] || 0) + 1)); p.items.forEach((id) => (usoI[id] = (usoI[id] || 0) + 1)); });
  igual(Object.keys(usoR).length, 100, "refranes usados");
  const totalItems = banco.situaciones.length + banco.completar.length + banco.corregir.length + banco.aplicar.length + 100;
  verdadero(Object.keys(usoI).length / totalItems > 0.95, "solo " + Object.keys(usoI).length + " de " + totalItems + " ítems");
  const v = Object.values(usoR); const prom = v.reduce((s, x) => s + x, 0) / v.length;
  console.log("      uso por refrán: mín " + Math.min(...v) + " · prom " + prom.toFixed(1) + " · máx " + Math.max(...v));
});
prueba("Identificador único de partida (formato DDH-AAAAMMDD-HHMM-XXXX, 1000 ids distintos)", () => {
  const s = new Set();
  for (let i = 0; i < 1000; i++) { const id = DDH.idPartida(DDH.nuevaSemilla()); verdadero(/^DDH-\d{8}-\d{4}-[0-9A-Z]{4}$/.test(id), id); s.add(id); }
  verdadero(s.size > 990, "ids repetidos: " + (1000 - s.size));
});
prueba("Historial en localStorage: la nueva partida evita la anterior y se guardan como máximo 10", () => {
  for (let i = 0; i < 12; i++) DDH.nuevaPartida({ nombres: "Prueba", apellidos: "Uno", curso: "1° Medio A" });
  const h = DDH.historial(); igual(h.length, 10);
  const a = h[h.length - 2], b = h[h.length - 1];
  b.items.forEach((id) => verdadero(a.items.indexOf(id) === -1));
  igual(DDH.estado.id, b.id);
});

/* =======================================================
   3. BANCOS DE CONTENIDOS
   ======================================================= */
console.log("\n3. Bancos de contenidos");
const req = { refranes: [datos.refranes.refranes, 100], situaciones: [datos.situaciones.situaciones, 200], completar: [datos.completar.completar, 100], corregir: [datos.corregir.corregir, 100], aplicar: [datos.aplicar.aplicar, 100], humor: [datos.humor.intervenciones, 60] };
Object.keys(req).forEach((k) => prueba(k + ": al menos " + req[k][1] + " (hay " + req[k][0].length + ") con identificadores únicos", () => {
  verdadero(req[k][0].length >= req[k][1]); igual(new Set(req[k][0].map((x) => x.id)).size, req[k][0].length);
}));
prueba("Cada desafío trae id, habilidad, dificultad, respuesta, explicación pedagógica y recursos", () => {
  ["refranes", "situaciones", "completar", "corregir", "aplicar"].forEach((k) => req[k][0].forEach((x) => {
    ["id", "habilidad", "dificultad", "respuesta", "explicacion", "recursos"].forEach((c) => verdadero(x[c] !== undefined && x[c] !== "" && x[c] !== null, k + " " + x.id + " sin " + c));
    verdadero([1, 2, 3].includes(x.dificultad), x.id + " dificultad");
  }));
  req.situaciones[0].forEach((x) => verdadero(x.alternativas.length >= 3, x.id + " alternativas"));
  req.completar[0].forEach((x) => verdadero(x.alternativas.finales.length === 3 && x.alternativas.palabras.length === 3, x.id + " alternativas"));
  req.corregir[0].forEach((x) => verdadero(x.alternativas.length >= 3, x.id + " alternativas"));
  req.aplicar[0].forEach((x) => { igual(x.alternativas.length, 3, x.id); igual(x.alternativas.filter((o) => o.correcta).length, 1, x.id); });
});
prueba("Las respuestas son coherentes con el refrán (completar y corregir reconstruyen el texto)", () => {
  req.completar[0].forEach((a) => { igual(a.inicio + " " + a.final, refIdx[a.refran].texto, a.id); igual(a.segmentos.join(" "), refIdx[a.refran].texto, a.id); });
  const n = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();
  req.corregir[0].forEach((b) => {
    const t = b.frase.map((x, i) => (i === b.mal ? b.aceptadas[0] : x)).join(" ");
    verdadero(n(t) === n(refIdx[b.refran].texto) || Object.keys(b.variantes).length || b.aceptadas.length > 1, b.id + ": " + t);
  });
});
prueba("Cobertura: cada refrán tiene 2 historietas, 1 de completar y 1 de aplicar", () => {
  banco.refranes.forEach((r) => {
    igual(req.situaciones[0].filter((s) => s.respuesta === r.id).length, 2, r.id + " situaciones");
    igual(req.completar[0].filter((s) => s.refran === r.id).length, 1, r.id + " completar");
    igual(req.aplicar[0].filter((s) => s.respuesta === r.id).length, 1, r.id + " aplicar");
  });
});
prueba("Sin preguntas prácticamente idénticas (similitud de vocabulario < 50 %)", () => {
  const pal = (t) => new Set(t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z ]/g, " ").split(/\s+/).filter((w) => w.length > 3));
  const jac = (a, b) => { let i = 0; a.forEach((x) => b.has(x) && i++); return i / (a.size + b.size - i || 1); };
  const txt = (vs) => vs.map((v) => v.cartucho + " " + v.globos.map((g) => g.texto).join(" ")).join(" ");
  [["situaciones", (s) => txt(s.vinetas) + " " + s.explicacion], ["aplicar", (c) => txt(c.problema)]].forEach(([k, f]) => {
    const l = req[k][0].map((x) => ({ id: x.id, p: pal(f(x)) }));
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) verdadero(jac(l[i].p, l[j].p) < 0.5, k + " " + l[i].id + "≈" + l[j].id);
  });
  igual(new Set(req.corregir[0].map((b) => b.frase.join(" "))).size, req.corregir[0].length, "frases de corrección repetidas");
});
prueba("Recursos gráficos válidos (escenarios, utilería, expresiones, poses)", () => {
  const ESC = "almacen caleta campo cancha cerro cocina estacion feria fonda liceo mercado paradero plaza sala taller".split(" ");
  const vs = []; req.situaciones[0].forEach((s) => vs.push(...s.vinetas)); req.aplicar[0].forEach((c) => { vs.push(...c.problema); c.alternativas.forEach((o) => vs.push(...o.vinetas)); });
  vs.forEach((v) => { verdadero(ESC.includes(v.escenario), v.escenario); verdadero(v.personajes.length <= 3); v.utileria.forEach((o) => verdadero(o.x >= 0 && o.x <= 100 && o.ancho > 0)); });
  console.log("      " + vs.length + " viñetas revisadas");
});
prueba("Intervenciones de Don Peiro para cada momento (despedida incluida)", () => {
  ["saludo", "ronda", "acierto", "error", "pista", "tienda", "recuperacion", "sello", "despedida"].forEach((m) => verdadero(req.humor[0].filter((h) => h.momento === m).length >= 5, m));
});

/* =======================================================
   4. PERSONAJES Y TEXTOS DE CADA PARTIDA
   ======================================================= */
console.log("\n4. Sorteo de personajes y marcadores");
prueba("En 20 partidas, ningún texto conserva marcadores {A}, {A:v} o {Q}", () => {
  for (let s = 1; s <= 20; s++) {
    ["S", "A", "B", "C"].forEach((t) => DDH.Banco.listas[t].forEach((x) => {
      const it = DDH.Banco.item(t, x.id, s * 7919);
      const j = JSON.stringify(it);
      verdadero(!/\{[A-Z](:v)?\}/.test(j), t + x.id + " conserva marcadores");
      verdadero(!/(^|[\s¡¿«"])([Aa]|[Dd]e) el /.test(j), t + x.id + " contracción sin hacer");
      verdadero(!/[a-záéíóú]íal |[a-z]ríal /.test(j), t + x.id + " contracción indebida");
    }));
  }
});
prueba("Los personajes de un mismo ítem son distintos y cambian entre partidas", () => {
  const vistos = new Set();
  for (let s = 1; s <= 30; s++) {
    const it = DDH.Banco.item("S", "S112", s * 104729);
    const v = Object.values(it.reparto); igual(new Set(v).size, v.length, "repetido en S112");
    vistos.add(it.reparto.A);
  }
  verdadero(vistos.size >= 4, "poca variedad: " + [...vistos].join(", "));
});
prueba("Mayúscula al comienzo de oración y artículo en minúscula a mitad de frase", () => {
  const it = DDH.Banco.item("S", "S112", 5);
  verdadero(/^[A-ZÁÉÍÓÚÑ¡¿]/.test(it.expl.t), it.expl.t);
  verdadero(!/ (El|La) (Benja|Coté|Pato|Tomi|Vicho)/.test(it.pregunta), it.pregunta);
});

console.log("\nResultado: " + ok + " pruebas correctas, " + fallas + " con fallas.\n");
process.exit(fallas ? 1 : 0);
